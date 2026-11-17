import json
import re
import time
import requests
from flask import current_app

class GeminiService:
    def __init__(self, api_key=None):
        self.api_key = api_key or current_app.config.get('GEMINI_API_KEY')
        self.model = "gemini-1.5-flash"
        self.base_url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent"

    def generate_text(self, prompt: str) -> str:
        if not self.api_key:
            return "Chưa cấu hình GEMINI_API_KEY."

        # Thử gọi với gemini-1.5-flash trước, nếu lỗi thì thử gemini-2.0-flash
        models_to_try = [self.model, "gemini-2.0-flash", "gemini-1.5-pro"]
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
        for m in models_to_try:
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

        url = f"{self.base_url}?key={self.api_key}"
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.1,
                "topP": 0.95,
                "maxOutputTokens": 4096
            }
        }

        try:
            res = requests.post(url, headers={"Content-Type": "application/json"}, json=payload, timeout=35)
            if res.status_code == 200:
                data = res.json()
                candidates = data.get('candidates', [])
                if candidates:
                    formatted = candidates[0].get('content', {}).get('parts', [])[0].get('text', '').strip()
                    # Loại bỏ code block thừa nếu có
                    if formatted.startswith("```"):
                        formatted = re.sub(r"^```(?:latex|markdown|text)?\n?", "", formatted)
                        formatted = re.sub(r"\n?```$", "", formatted)
                    return formatted
            raise Exception(f"Gemini API lỗi ({res.status_code}): {res.text}")
        except Exception as e:
            raise Exception(f"Không thể chuẩn hóa công thức: {str(e)}")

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
            parsed = json.loads(json_str)
            return parsed.get("questions", [])
        except Exception:
            return []

    def scan_pdf_exam(self, pdf_base64: str) -> dict:
        """
        Quét file PDF đề thi bằng Gemini 2.5 Flash để trích xuất cả Trắc nghiệm và Tự luận.
        """
        if not self.api_key:
            raise Exception("Chưa cấu hình GEMINI_API_KEY trong hệ thống.")

        # Xử lý chuỗi base64 nếu có header data:...
        raw_b64 = pdf_base64
        if ',' in pdf_base64:
            raw_b64 = pdf_base64.split(',', 1)[1]
        raw_b64 = re.sub(r'\s+', '', raw_b64)

        prompt = """Bạn là chuyên gia sư phạm và khảo thí Toán học cấp THCS tại Việt Nam.
Hãy phân tích tài liệu đề thi đính kèm trong file PDF, đọc kỹ toàn bộ nội dung và phân loại chính xác thành hai phần: TRẮC NGHIỆM (Multiple Choice) và TỰ LUẬN (Essay).

Yêu cầu cụ thể:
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

        url = f"{self.base_url}?key={self.api_key}"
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
                "maxOutputTokens": 8192,
                "response_mime_type": "application/json"
            }
        }

        res = None
        last_error = None
        for attempt in range(1, 4):
            try:
                res = requests.post(url, headers={"Content-Type": "application/json"}, json=payload, timeout=70)
                if res.status_code == 200:
                    break
                elif res.status_code in [503, 429]:
                    time.sleep(attempt * 2)
                    last_error = f"Lỗi từ Gemini API ({res.status_code}): {res.text}"
                else:
                    raise Exception(f"Lỗi từ Gemini API ({res.status_code}): {res.text}")
            except Exception as e:
                last_error = str(e)
                if attempt < 3:
                    time.sleep(attempt * 2)
                else:
                    raise Exception(f"Không thể kết nối đến Gemini sau 3 lần thử: {last_error}")

        if not res or res.status_code != 200:
            raise Exception(f"Lỗi từ Gemini API: {last_error}")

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

        try:
            data = json.loads(clean_text)
        except Exception:
            start_idx = clean_text.find('{')
            end_idx = clean_text.rfind('}')
            if start_idx != -1 and end_idx != -1 and end_idx > start_idx:
                data = json.loads(clean_text[start_idx:end_idx + 1])
            else:
                raise Exception(f"Không thể phân tích cấu trúc dữ liệu JSON từ AI: {raw_text[:200]}")

        # Chuẩn hóa dữ liệu trả về
        return {
            "title": data.get("title") or "Đề thi trích xuất từ PDF",
            "grade": int(data.get("grade") or 9),
            "duration_minutes": int(data.get("duration_minutes") or 45),
            "total_score": float(data.get("total_score") or 10.0),
            "difficulty": data.get("difficulty") or "medium",
            "mcq_questions": data.get("mcq_questions") or [],
            "essay_questions": data.get("essay_questions") or []
        }
