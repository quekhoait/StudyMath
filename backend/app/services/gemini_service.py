import base64
import binascii
import json
import re
from io import BytesIO
from threading import Lock
import requests
from flask import current_app
from app.services.question_answers import OBJECTIVE_TYPES, validate_question_options
from app.utils.exception import AppException

try:
    import json_repair
except ImportError:
    json_repair = None

PDF_RENDER_LOCK = Lock()
PDF_SECTION_TYPES = ('single', 'true_false_group', 'short_answer', 'essay')


class AIProviderError(AppException):
    def __init__(self, provider: str, upstream_status: int):
        if upstream_status in (401, 403):
            message = f'{provider} từ chối API Key hoặc quyền truy cập. Hãy kiểm tra khóa trong Hồ sơ.'
            status = 422
        elif upstream_status == 402:
            message = f'Tài khoản {provider} không đủ số dư. Hãy kiểm tra tài khoản hoặc đổi nhà cung cấp trong Hồ sơ.'
            status = 402
        elif upstream_status == 429:
            message = f'{provider} đang giới hạn số yêu cầu. Vui lòng thử lại sau.'
            status = 429
        elif upstream_status in (408, 504):
            message = f'{provider} phản hồi quá chậm. Vui lòng thử lại.'
            status = 504
        elif upstream_status == 503:
            message = f'Không thể kết nối tới {provider} hoặc dịch vụ đang bận. Hãy kiểm tra mạng/DNS hoặc đổi nhà cung cấp trong Hồ sơ.'
            status = 503
        else:
            message = f'Không nhận được phản hồi hợp lệ từ {provider}. Vui lòng thử lại.'
            status = 502
        super().__init__(message, status_code=status)


class GeminiService:
    def __init__(self, api_key=None, provider: str = 'gemini'):
        self.provider = provider if provider in ('gemini', 'groq') else 'gemini'
        self.api_key = api_key
        if self.provider == 'gemini' and not self.api_key:
            self.api_key = current_app.config.get('GEMINI_API_KEY')

    def _request_provider(self, label: str, url: str, headers: dict, payload: dict, timeout: int | tuple[int, int]):
        try:
            return requests.post(url, headers=headers, json=payload, timeout=timeout)
        except requests.Timeout:
            raise AIProviderError(label, 504) from None
        except requests.ConnectionError:
            raise AIProviderError(label, 503) from None
        except requests.RequestException:
            raise AIProviderError(label, 502) from None

    def _response_data(self, label: str, response) -> dict:
        if not response.ok:
            raise AIProviderError(label, response.status_code)
        try:
            result = response.json()
        except ValueError:
            raise AIProviderError(label, 502) from None
        if not isinstance(result, dict) or result.get("error"):
            raise AIProviderError(label, 502)
        return result

    def _call_groq(self, prompt: str | list, temperature: float = 0.4, max_tokens: int = 4096) -> str:
        vision = isinstance(prompt, list)
        payload = {
            "model": "qwen/qwen3.8-27b" if vision else "openai/gpt-oss-120b",
            "messages": [{"role": "user", "content": prompt}],
            "temperature": temperature,
            "max_completion_tokens": max_tokens,
        }
        if not vision:
            payload["reasoning_effort"] = "low"
        response = self._request_provider(
            "Groq",
            "https://api.groq.com/openai/v1/chat/completions",
            {"Authorization": f"Bearer {self.api_key}"},
            payload,
            timeout=60,
        )
        result = self._response_data("Groq", response)
        choices = result.get("choices") or []
        choice = choices[0] if choices else {}
        content = choice.get("message", {}).get("content")
        if not isinstance(content, str) or not content.strip() or choice.get("finish_reason") == "length":
            raise AIProviderError("Groq", 502)
        return content.strip()

    def _call_gemini(
        self, payload: dict, timeout: int | tuple[int, int], *, retry_on_timeout: bool = False
    ) -> str:
        headers = {"x-goog-api-key": self.api_key}
        models = ("gemini-3.8-flash", "gemini-3.5-flash-lite")
        fallback_statuses = {404, 429, 503}
        if retry_on_timeout:
            fallback_statuses.update((408, 500, 502, 504))
        timed_out = False
        for index, model in enumerate(models):
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
            has_fallback = index < len(models) - 1
            try:
                response = self._request_provider("Gemini", url, headers, payload, timeout)
            except AIProviderError as error:
                if not (retry_on_timeout and has_fallback and error.status_code == 504):
                    raise
                timed_out = True
                continue
            if not (has_fallback and response.status_code in fallback_statuses):
                break
            timed_out = response.status_code in (408, 504)

        if timed_out and response.status_code == 404:
            raise AIProviderError("Gemini", 504)
        result = self._response_data("Gemini", response)
        candidates = result.get("candidates") or []
        parts = candidates[0].get("content", {}).get("parts", []) if candidates else []
        content = "".join(part.get("text") or "" for part in parts if not part.get("thought")).strip()
        if not content:
            raise AIProviderError("Gemini", 502)
        return content

    def _call_text_model(self, prompt: str, temperature: float = 0.4, max_tokens: int = 4096) -> str:
        if not self.api_key:
            raise AppException("Chưa cấu hình API Key cho mô hình AI đang chọn.", status_code=400)

        if self.provider == 'groq':
            return self._call_groq(prompt, temperature=temperature, max_tokens=max_tokens)

        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": temperature,
                "topP": 0.95,
                "maxOutputTokens": max_tokens,
            },
        }
        return self._call_gemini(payload, timeout=35)

    def generate_text(self, prompt: str) -> str:
        return self._call_text_model(prompt, temperature=0.7, max_tokens=4096)

    def format_math_text(self, text: str) -> str:
        """
        Khôi phục và chuẩn hóa công thức Toán bị xáo trộn ký tự do copy từ PDF/Word,
        đồng thời chuyển đổi các biểu thức toán học sang định dạng LaTeX ($...$).
        """
        if not text or not text.strip():
            return text

        if not self.api_key:
            raise AppException("Chưa cấu hình API Key cho mô hình AI đang chọn.", status_code=400)

        prompt = f"""Bạn là một chuyên gia khảo thí và biên tập công thức Toán học cấp THCS tại Việt Nam.
Người dùng vừa copy một đoạn văn bản/câu hỏi/lời giải từ file PDF hoặc Word vào hệ thống, nhưng do cơ chế phân tầng ký tự của PDF (layers/glyphs), các công thức toán học, đa thức, số mũ, phân số, căn thức, hệ phương trình, dấu phép tính (+, -, =) bị đảo lộn vị trí, tách rời hoặc xáo trộn (Ví dụ: "( ) 5 4 5 42 Ax x x x x x x x = -- +- + ++ 2 24 32 4 2" thực chất là "$A(x) = 2x^5 - 2x - 4x^4 + 3x - 2x^5 + 4x^4 + x^2 + 2$").

Đoạn văn bản cần sửa và chuẩn hóa:
\"\"\"{text.strip()}\"\"\"

Yêu cầu thực hiện:
1. Phân tích ngữ cảnh toán học và khôi phục lại các biểu thức toán học một cách chính xác, logic, hợp lý nhất theo chương trình Toán THCS Việt Nam.
2. Tất cả các ký hiệu toán, biến số, đa thức, phương trình, hệ phương trình, số mũ, căn thức, phân số, hình học,... PHẢI được định dạng bằng cú pháp LaTeX KaTeX chuẩn:
   - Dùng cặp dấu $...$ cho công thức nội dòng (inline math).
   - Dùng cặp dấu $$...$$ cho công thức riêng dòng hoặc hệ phương trình lớn (block math).
   - Ví dụ chuẩn: $A(x) = 2x^5 - 2x - 4x^4 + 3x - 2x^5 + 4x^4 + x^2 + 2$, $\\frac{{a}}{{b}}$, $\\sqrt{{x}}$, $x^2 + 5x + 6 = 0$.
3. Giữ nguyên câu từ tiếng Việt, chỉ số câu (như "Câu 2.", "Bài 1:", "là:", "Tìm x để:").
4. Nếu có các phương án lựa chọn A, B, C, D thì giữ nguyên từng phương án và bọc công thức trong từng phương án bằng $...$.
5. Chỉ trả về DUY NHẤT nội dung văn bản đã được khôi phục và chuẩn hóa hoàn chỉnh, tuyệt đối KHÔNG kèm giải thích thêm, KHÔNG bọc toàn bộ bằng markdown code block ```text hoặc ```latex."""

        formatted = self._call_text_model(prompt, temperature=0.1, max_tokens=4096)
        if formatted.startswith("```"):
            formatted = re.sub(r"^```(?:latex|markdown|text)?\n?", "", formatted)
            formatted = re.sub(r"\n?```$", "", formatted)
        return formatted

    def tutor_math(self, question: str, mode: str = "guide", history: list = None) -> str:
        # Xử lý nhanh các câu chào hỏi/kiểm tra phổ biến
        clean_q = re.sub(r'[^\w\s]', '', question.strip().lower())
        greetings = {'help', 'hellp', 'chao', 'chao ban', 'xin chao', 'hi', 'hello', 'alo', 'oi'}
        if clean_q in greetings:
            return (
                "Chào bạn! 👋 Mình là **MathBot** – gia sư AI chuyên hỗ trợ môn Toán cấp THCS (Lớp 6 đến Lớp 9).\n\n"
                "Bạn đang gặp khó khăn ở bài toán nào? Hãy nhập đề bài (ví dụ: giải phương trình $x^2 - 5x + 6 = 0$, định lý Pythagore, rút gọn biểu thức phân số...) vào đây, mình sẽ hướng dẫn bạn phương pháp giải chi tiết từng bước nhé!"
            )

        mode_instructions = {
            "guide": "Hướng dẫn học sinh từng bước để tự suy luận và tự giải, KHÔNG đưa ra đáp án số cuối cùng ngay lập tức.",
            "hint": "Đưa ra 1-2 gợi ý cốt lõi, công thức liên quan để học sinh tự làm tiếp.",
            "solve": "Giải chi tiết từng bước rõ ràng, khoa học, có kết luận cụ thể.",
            "explain": "Giải thích định lý, lý thuyết và phương pháp tư duy đằng sau bài toán này."
        }
        instruction = mode_instructions.get(mode, mode_instructions["guide"])

        history_context = ""
        if history and isinstance(history, list) and len(history) > 0:
            lines = []
            for h in history:
                role = "Học sinh" if h.get("role") == "user" else "MathBot"
                lines.append(f"{role}: {h.get('content', '')}")
            history_context = "Lịch sử trò chuyện gần nhất:\n" + "\n".join(lines) + "\n\n"

        prompt = f"""Bạn là MathBot – gia sư AI chuyên dạy Toán cấp THCS (Lớp 6, 7, 8, 9) tại Việt Nam.
Phong cách giảng dạy: Thân thiện, sư phạm, nhiệt tình và kích thích tư duy học sinh.
Chế độ: {instruction}

Yêu cầu:
1. Viết công thức Toán bằng định dạng LaTeX KaTeX: Dùng $...$ cho công thức nội dòng (inline) và $$...$$ cho công thức riêng dòng (block). Ví dụ: $x^2 + 5x + 6 = 0$, $\\frac{{a}}{{b}}$, $\\sqrt{{x}}$.
2. Trình bày rõ ràng theo từng bước đánh số: Bước 1, Bước 2,...
3. Nếu học sinh chỉ chào hỏi ngắn (ví dụ: 'help', 'chào bạn', 'xin chào'...), hãy chào lại thân thiện, giới thiệu bản thân là MathBot và mời học sinh nhập bài toán cần giải đáp.

{history_context}Câu hỏi của học sinh:
{question}"""
        return self.generate_text(prompt)

    def extract_questions(self, query: str, grade: int = 9, question_type: str = 'single') -> list:
        option_descriptions = {
            'single': 'Bốn phương án A–D, chỉ một phương án có is_correct là true.',
            'true_false_group': 'Bốn nhận định dựa trên cùng một đề dẫn. Mỗi nhận định có label A–D, content là nội dung và is_correct là true nếu nhận định đúng hoặc false nếu sai.',
            'short_answer': 'Một phần tử options với label A, content là đáp án ngắn để so khớp và is_correct là true. Không đưa đáp án vào đề bài.',
        }
        prompt = f"""Bạn là chuyên gia thẩm định và biên soạn đề thi Toán THCS tại Việt Nam.
Hãy tìm kiếm và tạo ra 3-5 câu hỏi Toán THCS chất lượng cao thuộc khối Lớp {grade} với chủ đề: "{query}".
Dùng đúng dạng {question_type} cho mọi câu. Quy tắc trường options: {option_descriptions[question_type]}

Yêu cầu trả về DUY NHẤT một chuỗi JSON hợp lệ (không kèm theo bất kỳ chữ nào khác, không có markdown ```json):
{{
  "questions": [
    {{
      "content": "Nội dung câu hỏi Toán học (sử dụng công thức LaTeX $...$ hoặc $$...$$)",
      "type": "{question_type}",
      "difficulty": "medium",
      "options": [{{"label": "A", "content": "Nội dung theo quy tắc ở trên", "is_correct": true}}],
      "solution": "Lời giải chi tiết từng bước có $LaTeX$"
    }}
  ]
}}"""
        raw_text = self.generate_text(prompt)

        # Trích xuất JSON từ phản hồi
        json_str = raw_text.strip()
        if json_str.startswith("```"):
            json_str = re.sub(r"^```(json)?\n?", "", json_str)
            json_str = re.sub(r"\n?```$", "", json_str)

        try:
            if json_repair:
                parsed = json_repair.loads(json_str)
            else:
                parsed = json.loads(json_str, strict=False)
            questions = parsed.get("questions", []) if isinstance(parsed, dict) else []
        except Exception:
            return []
        if not isinstance(questions, list):
            return []
        if question_type not in OBJECTIVE_TYPES:
            return questions

        valid = []
        for question in questions:
            if not isinstance(question, dict) or question.get("type") != question_type or not str(question.get("content") or "").strip():
                continue
            try:
                validate_question_options(question_type, question.get("options"))
            except AppException:
                continue
            valid.append(question)
        return valid

    @staticmethod
    def _ordered_pdf_prompt(section_types: tuple[str, ...]) -> str:
        included = ', '.join(section_types or PDF_SECTION_TYPES)
        return f"""Đọc đề thi PDF và trả về JSON gồm title, grade, duration_minutes, total_score, difficulty và sections.
Chỉ trích xuất các dạng sau: {included}. Bỏ qua mọi câu và phần thuộc dạng khác. Nếu không có câu phù hợp, trả về sections: [].
Giữ nguyên thứ tự và ranh giới từng phần trong PDF, kể cả khi hai phần khác nhau có cùng dạng câu hỏi.
Nếu một phần của PDF trộn nhiều dạng, tách thành các nhóm liên tiếp theo đúng thứ tự xuất hiện. Hai dạng đúng/sai trong cùng một phần dùng chung nhóm true_false_group.
Nếu tài liệu không có tiêu đề phần, phân nhóm theo dạng câu hỏi liên tiếp. Không tạo câu hỏi mới.

Mỗi mục trong sections có title, type và questions. Sao chép nguyên tiêu đề phần từ PDF vào title, kể cả số phần. Nếu không có tiêu đề, dùng null.
Mỗi câu có type, content, score, difficulty, options và solution.
- single: câu chọn một đáp án. options có các lựa chọn A–D, đúng một lựa chọn có is_correct: true.
- Phần true_false_group có thể chứa cả hai dạng câu đúng/sai. Dùng type đúng của từng câu và giữ thứ tự trong phần.
  - true_false: mỗi nhận định độc lập là một câu. Nội dung nhận định nằm ở content. options có A (Đúng), B (Sai) và đúng một lựa chọn có is_correct: true.
  - true_false_group: câu có đề dẫn chung và bốn nhận định. Đề dẫn nằm ở content. options là bốn nhận định A–D, mỗi nhận định có is_correct là đúng/sai của chính nó.
- short_answer: câu chỉ yêu cầu kết quả ngắn. options chứa đáp án với label A và is_correct: true.
- essay: câu cần lời giải tự luận. options là [], solution là lời giải.
Giữ công thức ở dạng LaTeX và dùng điểm ghi trong PDF nếu có.
Ví dụ hình dạng JSON:
{{"title":"Đề kiểm tra","grade":9,"duration_minutes":45,"total_score":10,"difficulty":"medium","sections":[{{"title":"PHẦN II. CÂU TRẢ LỜI NGẮN","type":"short_answer","questions":[{{"type":"short_answer","content":"Tính 2 + 3.","score":0.5,"difficulty":"easy","options":[{{"label":"A","content":"5","is_correct":true}}],"solution":"2 + 3 = 5"}}]}}]}}"""

    def scan_pdf_exam(
        self, pdf_base64: str, mode: str = 'all', section_types: tuple[str, ...] = ()
    ) -> dict:
        """
        Quét file PDF đề thi bằng Gemini để trích xuất cả Trắc nghiệm và Tự luận.
        mode: 'all' | 'mcq' | 'essay' | 'hybrid'
        """
        if not self.api_key:
            raise Exception("Chưa cấu hình API Key AI trong hệ thống.")
        # Xử lý chuỗi base64 nếu có header data:...
        raw_b64 = pdf_base64
        if ',' in pdf_base64:
            raw_b64 = pdf_base64.split(',', 1)[1]
        raw_b64 = re.sub(r'\s+', '', raw_b64)

        mode_instructions = ""
        if mode == 'mcq':
            mode_instructions = """
CHÚ Ý QUAN TRỌNG VỀ ĐỊNH DẠNG:
- Chỉ trích xuất câu chấm tự động, gồm một đáp án, đúng/sai và trả lời ngắn. Bỏ qua câu tự luận.
- Trường "essay_questions" BẮT BUỘC trả về danh sách rỗng: []
"""
        elif mode == 'essay':
            mode_instructions = """
CHÚ Ý QUAN TRỌNG VỀ ĐỊNH DẠNG:
- Người dùng chỉ yêu cầu trích xuất câu hỏi TỰ LUẬN (Essay).
- Hãy CHỈ trích xuất các câu hỏi/bài toán tự luận. Bỏ qua hoàn toàn mọi câu trắc nghiệm A, B, C, D.
- Trường "mcq_questions" BẮT BUỘC trả về danh sách rỗng: []
"""

        prompt = (
            "Bạn là chuyên gia sư phạm và khảo thí Toán học cấp THCS tại Việt Nam.\n"
            "Hãy phân tích tài liệu đề thi đính kèm trong file PDF, đọc kỹ toàn bộ nội dung và phân loại chính xác thành hai phần: TRẮC NGHIỆM (Multiple Choice) và TỰ LUẬN (Essay).\n"
            + mode_instructions + "\n"
            + """Yêu cầu cụ thể:
1. Trích xuất thông tin chung của đề thi:
   - title: Tiêu đề đề thi (ví dụ: 'Đề kiểm tra giữa kì 1 Toán 9', trích từ tiêu đề đề thi hoặc đặt tiêu đề súc tích).
   - grade: Số nguyên khối lớp (6, 7, 8 hoặc 9). Nếu không rõ, hãy dựa vào nội dung kiến thức để suy luận.
   - duration_minutes: Thời gian làm bài theo phút (ví dụ: 45, 60, 90). Nếu không ghi, mặc định 45 hoặc 90.
   - total_score: Tổng thang điểm đề thi (thường là 10.0).
   - difficulty: Độ khó chung ('easy', 'medium', 'hard').

2. Phần Trắc nghiệm (mcq_questions):
   - content: Đề bài câu trắc nghiệm. Các công thức toán học giữ nguyên hoặc chuyển sang LaTeX chuẩn $...$.
   - type: 'single' cho câu chọn một đáp án, 'true_false' cho nhận định đúng/sai độc lập, 'true_false_group' cho câu đúng/sai gồm bốn nhận định, 'short_answer' cho câu chỉ yêu cầu kết quả ngắn.
   - score: Điểm số của câu (ví dụ: 0.25, 0.5, 1.0). Nếu đề không ghi rõ, tự phân bổ điểm hợp lý.
   - difficulty: 'easy', 'medium', hoặc 'hard'.
   - options của 'single': bốn lựa chọn có label A–D và chỉ một lựa chọn có is_correct: true.
   - options của 'true_false': A (Đúng), B (Sai), đúng một lựa chọn có is_correct: true. Mỗi nhận định độc lập là một câu có nội dung nằm ở content.
   - options của 'true_false_group': bốn nhận định a–d với label A–D. Mỗi nhận định có nội dung riêng và is_correct là true nếu đúng hoặc false nếu sai. Giữ phần đề dẫn ở content của câu.
   - options của 'short_answer': một phần tử có label "A", content là đáp án ngắn và is_correct: true.
   - solution: Lời giải thích ngắn gọn vì sao đáp án đó đúng.

3. Phần Tự luận (essay_questions):
   - content: Đề bài câu hỏi/bài toán tự luận (ví dụ: 'Bài 1 (2.0 điểm): Rút gọn biểu thức...'). Giữ nguyên công thức Toán dạng LaTeX $...$.
   - type: 'essay'
   - score: Điểm số của bài tự luận (ví dụ: 1.5, 2.0, 3.0).
   - difficulty: 'easy', 'medium', hoặc 'hard'.
   - solution: Hướng dẫn giải chi tiết từng bước, các bước biến đổi và kết quả cuối cùng.
   - solution_image_url: null

Định dạng JSON trả về bắt buộc:
{
  "title": "string",
  "grade": 9,
  "duration_minutes": 45,
  "total_score": 10.0,
  "difficulty": "medium",
  "mcq_questions": [
    {
      "content": "string",
      "type": "single",
      "score": 0.5,
      "difficulty": "medium",
      "options": [
        {"label": "A", "content": "string", "is_correct": false},
        {"label": "B", "content": "string", "is_correct": true},
        {"label": "C", "content": "string", "is_correct": false},
        {"label": "D", "content": "string", "is_correct": false}
      ],
      "solution": "string"
    }
  ],
  "essay_questions": [
    {
      "content": "string",
      "type": "essay",
      "score": 2.0,
      "difficulty": "medium",
      "solution": "string",
      "solution_image_url": null
    }
  ]
}"""
        )
        if mode == 'sections':
            prompt = self._ordered_pdf_prompt(section_types)

        prompt += (
            "\nĐối chiếu bảng đáp án theo đúng phần, số câu và thứ tự lựa chọn. "
            "Nếu PDF thiếu đáp án, tự giải từng câu và kiểm tra lại kết quả, đơn vị và từng nhận định. "
            "Điền sẵn đáp án đề xuất vào options bằng is_correct dạng boolean và ghi lời giải vào solution. "
            "Nếu thiếu dữ kiện hoặc đáp án mâu thuẫn với lời giải, để trống gợi ý cho giáo viên kiểm tra "
            "(is_correct: null cho lựa chọn chưa xác định, content rỗng cho đáp án ngắn chưa biết)."
        )

        if self.provider == 'groq':
            raw_text = self._scan_pdf_with_groq(raw_b64, prompt)
        else:
            raw_text = self._scan_pdf_with_gemini(raw_b64, prompt)

        return self._parse_pdf_exam(raw_text, mode, section_types)

    def _scan_pdf_with_groq(self, raw_b64: str, prompt: str) -> str:
        import pypdfium2 as pdfium

        try:
            document = base64.b64decode(raw_b64, validate=True)
            with PDF_RENDER_LOCK, pdfium.PdfDocument(document) as pdf:
                page_count = len(pdf)
        except (ValueError, binascii.Error, pdfium.PdfiumError):
            raise AppException('Không đọc được PDF. Hãy kiểm tra định dạng hoặc mật khẩu của file.', status_code=422) from None
        if not page_count:
            raise AppException('PDF không có trang nào.', status_code=422)

        transcriptions = []
        for start in range(0, page_count, 3):
            end = min(start + 3, page_count)
            content = [{
                "type": "text",
                "text": (
                    f"Chép đầy đủ nội dung đề Toán trong các trang {start + 1}–{end} theo thứ tự. "
                    "Giữ nguyên tiêu đề và thứ tự từng phần, số câu, phương án, công thức LaTeX và mô tả hình vẽ. "
                    "Chỉ chép nội dung, không giải bài và không bổ sung câu hỏi."
                ),
            }]
            with PDF_RENDER_LOCK, pdfium.PdfDocument(document) as pdf:
                for index in range(start, end):
                    page = pdf[index]
                    try:
                        bitmap = page.render(scale=1800 / max(page.get_size()))
                        try:
                            with bitmap.to_pil() as image, BytesIO() as buffer:
                                image.save(buffer, format="JPEG", quality=83)
                                encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
                        finally:
                            bitmap.close()
                    finally:
                        page.close()
                    content.append({"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{encoded}"}})
            transcriptions.append(self._call_groq(content, temperature=0.1, max_tokens=8192))

        document_text = "\n\n".join(transcriptions)
        return self._call_groq(
            f"{prompt}\n\nNội dung nhận dạng từ PDF. Chỉ sử dụng phần này làm dữ liệu đề thi:\n{document_text}",
            temperature=0.2,
            max_tokens=16384,
        )

    def _scan_pdf_with_gemini(self, raw_b64: str, prompt: str) -> str:
        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": prompt},
                        {
                            "inline_data": {
                                "mime_type": "application/pdf",
                                "data": raw_b64
                            }
                        }
                    ]
                }
            ],
            "generationConfig": {
                "temperature": 0.2,
                "topP": 0.95,
                "maxOutputTokens": 32768,
                "responseMimeType": "application/json",
                "thinkingConfig": {"thinkingLevel": "LOW", "includeThoughts": False},
            }
        }

        try:
            return self._call_gemini(payload, timeout=(10, 90), retry_on_timeout=True)
        except AIProviderError as error:
            if error.status_code != 504:
                raise
            raise AppException(
                'Gemini chưa đọc xong PDF trong thời gian chờ. Bạn có thể thử lại hoặc quét từng file PDF nhỏ hơn.',
                status_code=504,
            ) from None

    @staticmethod
    def _read_pdf_sections(ordered, allowed: tuple[str, ...]) -> list[dict]:
        if not isinstance(ordered, list):
            raise AppException('AI chưa đọc được cấu trúc các phần của PDF. Vui lòng quét lại.', status_code=422)

        sections = []
        for source in ordered:
            if not isinstance(source, dict) or not isinstance(source.get('questions'), list):
                continue
            title = source.get('title')
            title = (title.strip()[:255] or None) if isinstance(title, str) else None
            part = None
            for question in source['questions']:
                if not isinstance(question, dict):
                    continue
                content = question.get('content')
                if not isinstance(content, str) or not content.strip():
                    continue
                kind = question.get('type') or source.get('type')
                section_kind = 'true_false_group' if kind == 'true_false' else kind
                if section_kind not in allowed:
                    part = None
                    continue
                if part is None or part['type'] != section_kind:
                    part = {'title': title, 'type': section_kind, 'questions': []}
                    sections.append(part)
                part['questions'].append({**question, 'type': kind})
        return sections

    def _parse_pdf_exam(self, raw_text: str, mode: str, section_types: tuple[str, ...] = ()) -> dict:
        # Làm sạch chuỗi JSON nếu có markdown hoặc văn bản phụ
        clean_text = raw_text
        if "```" in clean_text:
            match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", clean_text)
            if match:
                clean_text = match.group(1).strip()

        # Giải mã JSON an toàn: kết hợp json_repair và json.loads (strict=False)
        data = None
        if json_repair:
            try:
                decoded = json_repair.loads(clean_text)
                if isinstance(decoded, dict):
                    data = decoded
            except Exception:
                pass

        if not data:
            try:
                data = json.loads(clean_text, strict=False)
            except Exception:
                start_idx = clean_text.find('{')
                end_idx = clean_text.rfind('}')
                if start_idx != -1 and end_idx != -1 and end_idx > start_idx:
                    sub = clean_text[start_idx:end_idx + 1]
                    if json_repair:
                        try:
                            data = json_repair.loads(sub)
                        except Exception:
                            pass
                    if not data:
                        try:
                            data = json.loads(sub, strict=False)
                        except Exception:
                            pass
                elif json_repair:
                    try:
                        data = json_repair.loads(clean_text)
                    except Exception:
                        pass

        if not isinstance(data, dict):
            raise Exception(f"Không thể phân tích cấu trúc dữ liệu JSON từ AI: {raw_text[:200]}")

        mcq_questions = data.get("mcq_questions") or []
        essay_questions = data.get("essay_questions") or []
        sections = []

        if mode == 'sections':
            sections = self._read_pdf_sections(data.get('sections'), section_types or PDF_SECTION_TYPES)
            mcq_questions = [q for section in sections if section['type'] != 'essay' for q in section['questions']]
            essay_questions = [q for section in sections if section['type'] == 'essay' for q in section['questions']]
        elif mode == 'mcq':
            essay_questions = []
        elif mode == 'essay':
            mcq_questions = []

        for question in mcq_questions:
            options = question.get('options') if isinstance(question, dict) else None
            if not isinstance(options, list) or any(not isinstance(opt, dict) for opt in options):
                raise AppException('AI trả về danh sách lựa chọn không hợp lệ. Vui lòng quét lại.', status_code=422)
            if question.get('type') == 'short_answer' and not options:
                options.append({'label': 'A', 'content': '', 'is_correct': True})
            for option in options:
                value = option.get('is_correct')
                if isinstance(value, str):
                    value = {'true': True, 'false': False}.get(value.strip().lower())
                option['is_correct'] = value if type(value) is bool else None
                if question.get('type') == 'short_answer':
                    option['is_correct'] = True
            if question.get('type', 'single') in ('single', 'true_false'):
                if sum(opt['is_correct'] is True for opt in options) == 1:
                    for opt in options:
                        opt['is_correct'] = opt['is_correct'] is True
                else:
                    for opt in options:
                        opt['is_correct'] = None

        return {
            "title": data.get("title") or "Đề thi trích xuất từ PDF",
            "grade": int(data.get("grade") or 9),
            "duration_minutes": int(data.get("duration_minutes") or 45),
            "total_score": float(data.get("total_score") or 10.0),
            "difficulty": data.get("difficulty") or "medium",
            **({'sections': sections} if mode == 'sections' else {}),
            "mcq_questions": mcq_questions,
            "essay_questions": essay_questions
        }

    def generate_geometry_spec(self, description: str) -> dict:
        """
        Phân tích mô tả hình học tiếng Việt bằng Gemini và trả về hình vẽ SVG (2D/3D)
        kèm thông số fallback để hiển thị và import vào đề thi.
        """
        if not self.api_key:
            raise Exception("Chưa cấu hình GEMINI_API_KEY trong hệ thống.")

        shapes_2d = {"triangle_right", "triangle_acute", "circle_tangent", "trapezoid", "parallelogram", "oxy_parabola"}
        shapes_3d = {"pyramid4", "tetrahedron", "prism3", "cuboid", "cylinder", "cone", "sphere"}

        prompt = f"""Bạn là chuyên gia sư phạm Toán học và thiết kế hình vẽ SVG chuẩn mực cho đề thi Toán Việt Nam.
Hãy phân tích mô tả hình học sau và trả về DUY NHẤT một JSON object hợp lệ (không bọc markdown ```json, không giải thích thêm) theo schema:
{{
  "dim": "2d" hoặc "3d",
  "shape": một trong các mã dự phòng:
    - 3d: "pyramid4", "tetrahedron", "prism3", "cuboid", "cylinder", "cone", "sphere"
    - 2d: "triangle_right", "triangle_acute", "circle_tangent", "trapezoid", "parallelogram", "oxy_parabola"
  "title": "Tên ngắn gọn của hình (tiếng Việt)",
  "customLabels": ["A", "B", "C"] hoặc null,
  "note": "Chú thích kích thước ngắn gọn nếu có (vd: a=4, h=5)" hoặc null,
  "showHeight": true,
  "svgInner": "Chuỗi các thẻ SVG con (<line>, <path>, <circle>, <ellipse>, <polygon>, <text>...) nằm trong khung viewBox='0 0 360 165'. Yêu cầu: vẽ chính xác theo mô tả của giáo viên, nét liền màu #1e293b stroke-width='1.8', nét khuất/đứt trong 3D dùng stroke-dasharray='5,4' màu #64748b, đường cao màu #e11d48 stroke-dasharray='4,3', ký hiệu góc vuông đầy đủ, nhãn đỉnh font-size='12' font-weight='bold' fill='#0f172a', căn giữa đẹp mắt trong vùng x:[40..320], y:[18..148]."
}}

Mô tả hình cần vẽ:
\"\"\"{description.strip()}\"\"\""""

        raw_text = self._call_text_model(prompt, temperature=0.2, max_tokens=2048)

        clean_text = raw_text
        if "```" in clean_text:
            match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", clean_text)
            if match:
                clean_text = match.group(1).strip()

        data = None
        if json_repair:
            try:
                decoded = json_repair.loads(clean_text)
                if isinstance(decoded, dict):
                    data = decoded
            except Exception:
                pass
        if not data:
            try:
                data = json.loads(clean_text, strict=False)
            except Exception:
                start_idx = clean_text.find('{')
                end_idx = clean_text.rfind('}')
                if start_idx != -1 and end_idx > start_idx:
                    data = json.loads(clean_text[start_idx:end_idx + 1], strict=False)

        if not isinstance(data, dict):
            raise Exception("Phản hồi AI không phải JSON hợp lệ.")

        dim = data.get("dim") if data.get("dim") in ("2d", "3d") else "3d"
        shape = data.get("shape")
        if dim == "2d" and shape not in shapes_2d:
            shape = "triangle_right"
        elif dim == "3d" and shape not in shapes_3d:
            shape = "pyramid4"

        labels = data.get("customLabels")
        if not isinstance(labels, list):
            labels = None
        else:
            labels = [str(x).strip() for x in labels if str(x).strip()][:8] or None

        svg_inner = data.get("svgInner")
        if isinstance(svg_inner, str) and svg_inner.strip():
            # Loại bỏ thẻ/thuộc tính nguy hiểm (XSS) và bóc tách nếu AI bọc thẻ <svg>
            svg_inner = re.sub(r"<script[\s\S]*?</script>", "", svg_inner, flags=re.IGNORECASE)
            svg_inner = re.sub(r"\son\w+\s*=\s*(['\"]).*?\1", "", svg_inner, flags=re.IGNORECASE)
            svg_inner = re.sub(r"javascript:", "", svg_inner, flags=re.IGNORECASE)
            inner_match = re.search(r"<svg[^>]*>([\s\S]*?)</svg>", svg_inner, flags=re.IGNORECASE)
            if inner_match:
                svg_inner = inner_match.group(1).strip()
        else:
            svg_inner = None

        return {
            "dim": dim,
            "shape": shape,
            "title": str(data.get("title")).strip() if data.get("title") else None,
            "customLabels": labels,
            "note": str(data.get("note")).strip() if data.get("note") else None,
            "showHeight": bool(data.get("showHeight", True)),
            "svgInner": svg_inner,
        }

    def generate_3d_scene(self, description: str) -> dict:
        """
        Dựng mô hình hình học không gian 3D thực tế (đỉnh, mặt, cạnh, mặt cong, công thức)
        từ mô tả tiếng Việt bằng Gemini AI.
        """
        if not self.api_key:
            raise Exception("Chưa cấu hình GEMINI_API_KEY trong hệ thống.")

        prompt = f"""Bạn là chuyên gia Hình học Không gian 3D và Đồ họa 3D toán học.
Hãy phân tích mô tả hình không gian sau và trả về DUY NHẤT một JSON object hợp lệ (không bọc markdown ```json, không giải thích thêm) để render mô hình 3D tương tác thực tế (hệ trục Y hướng lên trên, X sang phải, Z hướng ra ngoài, tâm hình gần (0, 0, 0), kích thước nằm trong khoảng [-2.0 .. 2.0]):

Schema bắt buộc:
{{
  "title": "Tên ngắn gọn của mô hình 3D (tiếng Việt)",
  "description": "Mô tả ngắn gọn cấu trúc không gian của hình (1-2 câu tiếng Việt)",
  "formulas": [
    {{"label": "Tên công thức (vd: Thể tích)", "latex": "V = \\\\frac{{1}}{{3}} S_{{đáy}} \\\\cdot h"}}
  ],
  "vertices": [
    {{"id": "S", "label": "S", "x": 0.0, "y": 1.6, "z": 0.0}}
  ],
  "faces": [
    {{"vertices": ["A", "B", "C", "D"], "color": "#4f46e5", "opacity": 0.32}}
  ],
  "edges": [
    {{"from": "S", "to": "A", "style": "solid" | "dashed" | "height" | "highlight"}}
  ],
  "curvedSurfaces": [
    {{"type": "cylinder" | "cone" | "sphere", "radius": 1.1, "height": 2.2, "center": [0, 0, 0], "color": "#4f46e5"}}
  ],
  "annotations": [
    {{"from": "S", "to": "O", "text": "h"}}
  ]
}}

Quy tắc hình học quan trọng:
1. Nếu là hình đa diện (chóp, tứ diện, lăng trụ, hình hộp, chóp cụt, bát diện, mặt cắt...): khai báo đầy đủ `vertices`, `faces` (để tô bóng 3D thực tế, thứ tự đỉnh tạo thành đa giác lồi), và `edges`. Đặt `curvedSurfaces: []`.
2. Nếu là khối tròn xoay (hình trụ, hình nón, hình cầu, hoặc kết hợp trụ+nón): dùng `curvedSurfaces` kết hợp thêm `vertices`/`edges` cho trục, đường cao, bán kính, đường sinh.
3. Nếu mô tả có mặt phẳng cắt (thiết diện) hoặc điểm trung điểm M, N: tạo thêm `vertices` và `faces` riêng màu `#f59e0b` (opacity 0.45) để làm nổi bật mặt cắt/điểm đặc biệt!
4. Đường cao, trục vuông góc dùng `"style": "height"`. Đường nối phụ/đường khuất bên trong dùng `"style": "dashed"`.

Mô tả hình không gian của người dùng:
\"\"\"{description.strip()}\"\"\""""

        raw_text = self._call_text_model(prompt, temperature=0.15, max_tokens=4096)

        clean_text = raw_text
        if "```" in clean_text:
            match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", clean_text)
            if match:
                clean_text = match.group(1).strip()

        data = None
        if json_repair:
            try:
                decoded = json_repair.loads(clean_text)
                if isinstance(decoded, dict):
                    data = decoded
            except Exception:
                pass
        if not data:
            try:
                data = json.loads(clean_text, strict=False)
            except Exception:
                start_idx = clean_text.find('{')
                end_idx = clean_text.rfind('}')
                if start_idx != -1 and end_idx > start_idx:
                    data = json.loads(clean_text[start_idx:end_idx + 1], strict=False)

        if not isinstance(data, dict):
            raise Exception("Phản hồi AI không phải JSON hợp lệ.")

        vertices = []
        valid_ids = set()
        for v in (data.get("vertices") or []):
            if isinstance(v, dict) and v.get("id") is not None:
                vid = str(v["id"]).strip()
                if not vid:
                    continue
                valid_ids.add(vid)
                vertices.append({
                    "id": vid,
                    "label": str(v.get("label") or vid).strip(),
                    "x": float(v.get("x", 0.0)),
                    "y": float(v.get("y", 0.0)),
                    "z": float(v.get("z", 0.0)),
                })

        faces = []
        for f in (data.get("faces") or []):
            if isinstance(f, dict) and isinstance(f.get("vertices"), list):
                f_verts = [str(x).strip() for x in f["vertices"] if str(x).strip() in valid_ids]
                if len(f_verts) >= 3:
                    faces.append({
                        "vertices": f_verts,
                        "color": str(f.get("color") or "#4f46e5"),
                        "opacity": max(0.1, min(0.95, float(f.get("opacity", 0.32)))),
                    })

        edges = []
        for e in (data.get("edges") or []):
            if isinstance(e, dict):
                fr = str(e.get("from", "")).strip()
                to = str(e.get("to", "")).strip()
                if fr in valid_ids and to in valid_ids and fr != to:
                    style = e.get("style") if e.get("style") in ("solid", "dashed", "height", "highlight") else "solid"
                    edges.append({"from": fr, "to": to, "style": style})

        curved = []
        for cs in (data.get("curvedSurfaces") or []):
            if isinstance(cs, dict) and cs.get("type") in ("cylinder", "cone", "sphere"):
                center = cs.get("center") if isinstance(cs.get("center"), list) and len(cs["center"]) == 3 else [0, 0, 0]
                curved.append({
                    "type": cs["type"],
                    "radius": max(0.3, min(2.2, float(cs.get("radius", 1.1)))),
                    "height": max(0.5, min(3.2, float(cs.get("height", 2.2)))),
                    "center": [float(center[0]), float(center[1]), float(center[2])],
                    "color": str(cs.get("color") or "#4f46e5"),
                })

        formulas = []
        for fm in (data.get("formulas") or []):
            if isinstance(fm, dict) and fm.get("latex"):
                formulas.append({
                    "label": str(fm.get("label") or "Công thức").strip(),
                    "latex": str(fm["latex"]).strip(),
                })

        annotations = []
        for an in (data.get("annotations") or []):
            if isinstance(an, dict):
                fr = str(an.get("from", "")).strip()
                to = str(an.get("to", "")).strip()
                txt = str(an.get("text", "")).strip()
                if fr in valid_ids and to in valid_ids and txt:
                    annotations.append({"from": fr, "to": to, "text": txt})

        return {
            "title": str(data.get("title") or "Mô hình 3D AI").strip(),
            "description": str(data.get("description") or "").strip(),
            "formulas": formulas,
            "vertices": vertices,
            "faces": faces,
            "edges": edges,
            "curvedSurfaces": curved,
            "annotations": annotations,
        }
