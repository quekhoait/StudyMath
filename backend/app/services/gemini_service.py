import json
import re
import time
import requests
from flask import current_app

try:
    import json_repair
except ImportError:
    json_repair = None

class GeminiService:
    def __init__(self, api_key=None):
        self.api_key = api_key or current_app.config.get('GEMINI_API_KEY')
        # Model chính thức hỗ trợ multimodal & generateContent trên v1beta
        self.model = "gemini-2.5-flash"
        self.models_to_try = ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"]
        self.base_url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent"

    def generate_text(self, prompt: str) -> str:
        if not self.api_key:
            return "Chưa cấu hình GEMINI_API_KEY."

        headers = {"Content-Type": "application/json"}
        payload = {
            "contents": [
                {
                    "parts": [{"text": prompt}]
                }
            ],
            "generationConfig": {
                "temperature": 0.7,
                "topP": 0.95,
                "maxOutputTokens": 4096
            }
        }

        last_error = ""
        for m in self.models_to_try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent?key={self.api_key}"
            try:
                res = requests.post(url, headers=headers, json=payload, timeout=40)
                if res.status_code == 200:
                    data = res.json()
                    candidates = data.get('candidates', [])
                    if candidates:
                        return candidates[0]['content']['parts'][0]['text']
                else:
                    last_error = f"Mã {res.status_code}: {res.text}"
            except Exception as e:
                last_error = str(e)

        return f"Xin lỗi, hiện tại hệ thống AI đang bận hoặc lỗi kết nối. ({last_error})"

    def format_math_text(self, text: str) -> str:
        """
        Khôi phục và chuẩn hóa công thức Toán bị xáo trộn ký tự do copy từ PDF/Word,
        đồng thời chuyển đổi các biểu thức toán học sang định dạng LaTeX ($...$).
        """
        if not text or not text.strip():
            return text

        if not self.api_key:
            raise Exception("Chưa cấu hình GEMINI_API_KEY trong hệ thống.")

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

        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.1,
                "topP": 0.95,
                "maxOutputTokens": 4096
            }
        }

        last_err = ""
        for m in self.models_to_try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent?key={self.api_key}"
            try:
                res = requests.post(url, headers={"Content-Type": "application/json"}, json=payload, timeout=35)
                if res.status_code == 200:
                    data = res.json()
                    candidates = data.get('candidates', [])
                    if candidates:
                        formatted = candidates[0].get('content', {}).get('parts', [])[0].get('text', '').strip()
                        if formatted.startswith("```"):
                            formatted = re.sub(r"^```(?:latex|markdown|text)?\n?", "", formatted)
                            formatted = re.sub(r"\n?```$", "", formatted)
                        return formatted
                else:
                    last_err = f"Gemini {m} lỗi ({res.status_code}): {res.text}"
            except Exception as e:
                last_err = str(e)

        raise Exception(f"Không thể chuẩn hóa công thức: {last_err}")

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

    def extract_questions(self, query: str, grade: int = 9) -> list:
        prompt = f"""Bạn là chuyên gia thẩm định và biên soạn đề thi Toán THCS tại Việt Nam.
Hãy tìm kiếm và tạo ra 3-5 câu hỏi Toán THCS chất lượng cao thuộc khối Lớp {grade} với chủ đề: "{query}".

Yêu cầu trả về DUY NHẤT một chuỗi JSON hợp lệ (không kèm theo bất kỳ chữ nào khác, không có markdown ```json):
{{
  "questions": [
    {{
      "content": "Nội dung câu hỏi Toán học (sử dụng công thức LaTeX $...$ hoặc $$...$$)",
      "type": "single",
      "difficulty": "medium",
      "options": [
        {{"label": "A", "content": "Nội dung phương án A với $LaTeX$", "is_correct": false}},
        {{"label": "B", "content": "Nội dung phương án B với $LaTeX$", "is_correct": true}},
        {{"label": "C", "content": "Nội dung phương án C với $LaTeX$", "is_correct": false}},
        {{"label": "D", "content": "Nội dung phương án D với $LaTeX$", "is_correct": false}}
      ],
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
            if isinstance(parsed, dict):
                return parsed.get("questions", [])
            return []
        except Exception:
            return []

    def scan_pdf_exam(self, pdf_base64: str, mode: str = 'all') -> dict:
        """
        Quét file PDF đề thi bằng Gemini 2.5 Flash / 3.5 Flash để trích xuất cả Trắc nghiệm và Tự luận.
        mode: 'all' | 'mcq' | 'essay' | 'hybrid'
        """
        if not self.api_key:
            raise Exception("Chưa cấu hình GEMINI_API_KEY trong hệ thống.")

        # Xử lý chuỗi base64 nếu có header data:...
        raw_b64 = pdf_base64
        if ',' in pdf_base64:
            raw_b64 = pdf_base64.split(',', 1)[1]
        raw_b64 = re.sub(r'\s+', '', raw_b64)

        mode_instructions = ""
        if mode == 'mcq':
            mode_instructions = """
CHÚ Ý QUAN TRỌNG VỀ ĐỊNH DẠNG:
- Người dùng chỉ yêu cầu trích xuất câu hỏi TRẮC NGHIỆM (Multiple Choice).
- Hãy CHỈ trích xuất các câu trắc nghiệm có phương án lựa chọn (A, B, C, D). Bỏ qua hoàn toàn mọi câu hỏi tự luận.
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
   - type: 'single'
   - score: Điểm số của câu (ví dụ: 0.25, 0.5, 1.0). Nếu đề không ghi rõ, tự phân bổ điểm hợp lý.
   - difficulty: 'easy', 'medium', hoặc 'hard'.
   - options: Mảng đủ 4 đáp án [ { "label": "A", "content": "...", "is_correct": bool }, { "label": "B", ... } ]. Nếu đề thi có đáp án hoặc bạn giải được, hãy đánh dấu chính xác is_correct: true cho phương án đúng (duy nhất 1 đáp án true).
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
                "response_mime_type": "application/json"
            }
        }

        res = None
        last_error = None

        # Thử lần lượt các model được hỗ trợ tốt nhất trên Gemini v1beta
        for m in self.models_to_try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent?key={self.api_key}"
            for attempt in range(1, 3):
                try:
                    res = requests.post(url, headers={"Content-Type": "application/json"}, json=payload, timeout=75)
                    if res.status_code == 200:
                        break
                    elif res.status_code in [503, 429]:
                        time.sleep(attempt * 2)
                        last_error = f"Lỗi từ Gemini {m} ({res.status_code}): {res.text}"
                    else:
                        last_error = f"Lỗi từ Gemini {m} ({res.status_code}): {res.text}"
                        break
                except Exception as e:
                    last_error = str(e)
                    time.sleep(attempt * 2)

            if res and res.status_code == 200:
                break

        if not res or res.status_code != 200:
            raise Exception(f"Không thể phân tích file PDF qua Gemini: {last_error}")

        res_data = res.json()
        candidates = res_data.get('candidates', [])
        if not candidates:
            feedback = res_data.get('promptFeedback', {})
            raise Exception(f"Gemini không trả về kết quả (Prompt Feedback: {feedback})")

        candidate = candidates[0]
        parts = candidate.get('content', {}).get('parts', [])
        if not parts:
            finish_reason = candidate.get('finishReason', 'UNKNOWN')
            raise Exception(f"Phản hồi từ Gemini rỗng (Finish Reason: {finish_reason})")

        raw_text = parts[0].get('text', '{}').strip()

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

        if mode == 'mcq':
            essay_questions = []
        elif mode == 'essay':
            mcq_questions = []

        # Chuẩn hóa dữ liệu trả về
        return {
            "title": data.get("title") or "Đề thi trích xuất từ PDF",
            "grade": int(data.get("grade") or 9),
            "duration_minutes": int(data.get("duration_minutes") or 45),
            "total_score": float(data.get("total_score") or 10.0),
            "difficulty": data.get("difficulty") or "medium",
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

        headers = {"Content-Type": "application/json"}
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.2,
                "maxOutputTokens": 2048,
            },
        }

        last_error = ""
        raw_text = ""
        for m in self.models_to_try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent?key={self.api_key}"
            try:
                res = requests.post(url, headers=headers, json=payload, timeout=30)
                if res.status_code == 200:
                    candidates = res.json().get("candidates", [])
                    if candidates:
                        parts = candidates[0].get("content", {}).get("parts", [])
                        if parts:
                            raw_text = parts[0].get("text", "").strip()
                            if raw_text:
                                break
                else:
                    last_error = f"Mã {res.status_code}: {res.text[:200]}"
            except Exception as e:
                last_error = str(e)

        if not raw_text:
            raise Exception(f"Không thể gọi Gemini dựng hình: {last_error}")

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

        headers = {"Content-Type": "application/json"}
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.15,
                "maxOutputTokens": 4096,
            },
        }

        last_error = ""
        raw_text = ""
        for m in self.models_to_try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent?key={self.api_key}"
            try:
                res = requests.post(url, headers=headers, json=payload, timeout=35)
                if res.status_code == 200:
                    candidates = res.json().get("candidates", [])
                    if candidates:
                        parts = candidates[0].get("content", {}).get("parts", [])
                        if parts:
                            raw_text = parts[0].get("text", "").strip()
                            if raw_text:
                                break
                else:
                    last_error = f"Mã {res.status_code}: {res.text[:200]}"
            except Exception as e:
                last_error = str(e)

        if not raw_text:
            raise Exception(f"Không thể gọi Gemini dựng mô hình 3D: {last_error}")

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
