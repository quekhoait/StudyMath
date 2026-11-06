import json
import re
import requests
from flask import current_app

class GeminiService:
    def __init__(self, api_key=None):
        self.api_key = api_key or current_app.config.get('GEMINI_API_KEY')
        self.base_url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent"

    def generate_text(self, prompt: str) -> str:
        if not self.api_key:
            return "Chưa cấu hình GEMINI_API_KEY."

        url = f"{self.base_url}?key={self.api_key}"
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

        try:
            res = requests.post(url, headers=headers, json=payload, timeout=30)
            if res.status_code == 200:
                data = res.json()
                return data['candidates'][0]['content']['parts'][0]['text']
            else:
                return f"Lỗi gọi Gemini API (Mã: {res.status_code}): {res.text}"
        except Exception as e:
            return f"Không thể kết nối đến Gemini: {str(e)}"

    def tutor_math(self, question: str, mode: str = "guide") -> str:
        mode_instructions = {
            "guide": "Hướng dẫn học sinh từng bước để tự suy luận và tự giải, KHÔNG đưa ra đáp án số cuối cùng ngay lập tức.",
            "hint": "Đưa ra 1-2 gợi ý cốt lõi, công thức liên quan để học sinh tự làm tiếp.",
            "solve": "Giải chi tiết từng bước rõ ràng, khoa học, có kết luận cụ thể.",
            "explain": "Giải thích định lý, lý thuyết và phương pháp tư duy đằng sau bài toán này."
        }
        instruction = mode_instructions.get(mode, mode_instructions["guide"])

        prompt = f"""Bạn là MathBot – gia sư AI chuyên dạy Toán cấp THCS (Lớp 6, 7, 8, 9) tại Việt Nam.
Phong cách giảng dạy: Thân thiện, sư phạm, nhiệt tình và kích thích tư duy học sinh.
Chế độ: {instruction}

Yêu cầu:
1. Viết công thức Toán bằng định dạng LaTeX: Dùng $...$ cho công thức nội dòng (inline) và $$...$$ cho công thức riêng dòng (block).
2. Trình bày rõ ràng theo từng bước đánh số: Bước 1, Bước 2,...

Câu hỏi của học sinh:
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

