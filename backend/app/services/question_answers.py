import json
import re
import unicodedata
from decimal import Decimal

from app.utils.exception import AppException


OBJECTIVE_TYPES = ('true_false', 'true_false_group', 'short_answer')
STATEMENT_LABELS = ('A', 'B', 'C', 'D')


def validate_question_options(question_type, options):
    if question_type in OBJECTIVE_TYPES and (
        not isinstance(options, list) or any(not isinstance(opt, dict) for opt in options)
    ):
        raise AppException('Danh sách đáp án không hợp lệ.')
    if question_type == 'true_false':
        if (
            len(options) != 2
            or any(
                not isinstance(opt.get('label'), str) or not opt['label'].strip()
                or not isinstance(opt.get('content'), str) or not opt['content'].strip()
                or type(opt.get('is_correct')) is not bool
                for opt in options
            )
            or len({opt['label'].upper() for opt in options}) != 2
            or sum(opt['is_correct'] for opt in options) != 1
        ):
            raise AppException('Mỗi nhận định riêng cần có hai lựa chọn và một đáp án Đúng hoặc Sai.')
    elif question_type == 'true_false_group':
        if (
            len(options) != len(STATEMENT_LABELS)
            or any(
                opt.get('label') not in STATEMENT_LABELS
                or not isinstance(opt.get('content'), str) or not opt['content'].strip()
                or type(opt.get('is_correct')) is not bool
                for opt in options
            )
            or {opt['label'] for opt in options} != set(STATEMENT_LABELS)
        ):
            raise AppException('Câu đúng/sai cần đủ bốn nhận định a–d và đáp án đúng hoặc sai cho từng nhận định.')
    elif question_type == 'short_answer':
        if not options or any(
            not isinstance(opt.get('content'), str) or not opt['content'].strip() or opt.get('is_correct') is not True
            for opt in options
        ):
            raise AppException('Câu trả lời ngắn cần có ít nhất một đáp án hợp lệ.')


def _normalize_short_answer(value):
    text = ' '.join(unicodedata.normalize('NFC', value).split())
    if re.fullmatch(r'[+-]?(?:[0-9]+(?:[.,][0-9]+)?|[.,][0-9]+)', text):
        return Decimal(text.replace(',', '.'))
    return text


def _read_statements(answer):
    if isinstance(answer, str):
        try:
            answer = json.loads(answer)
        except ValueError:
            return {}
    if not isinstance(answer, dict):
        return {}
    return {label: answer[label] for label in STATEMENT_LABELS if type(answer.get(label)) is bool}


def grade_answer(question, answer):
    """Return the stored answer, whether it is fully correct, and the fraction earned."""
    if question.type == 'true_false_group':
        choices = _read_statements(answer)
        matched = sum(opt.label in choices and choices[opt.label] is opt.is_correct for opt in question.options)
        return json.dumps(choices) if choices else '', matched == 4, matched / 4

    answer = str(answer if answer is not None else '').strip()
    if question.type == 'short_answer':
        normalized = _normalize_short_answer(answer)
        correct = bool(answer) and any(
            opt.is_correct and normalized == _normalize_short_answer(opt.content)
            for opt in question.options
        )
    else:
        expected = next((opt.label for opt in question.options if opt.is_correct), None)
        correct = bool(expected and answer.upper() == expected.upper())
    return answer, correct, float(correct)


def answer_key(question):
    if question.type == 'true_false_group':
        return _format_statements({opt.label: opt.is_correct for opt in question.options})
    if question.type == 'short_answer':
        return ' / '.join(opt.content for opt in question.options if opt.is_correct)
    return next((opt.label for opt in question.options if opt.is_correct), None)


def _format_statements(choices):
    return ', '.join(
        f'{label.lower()}) {"Đúng" if choices[label] else "Sai"}'
        for label in STATEMENT_LABELS if label in choices
    )


def display_answer(question, answer):
    return _format_statements(_read_statements(answer)) if question.type == 'true_false_group' else answer


def objective_exam_score(exam, correct_count, earned_points):
    if not exam.questions:
        return 0.0
    if any(eq.question and eq.question.type in OBJECTIVE_TYPES for eq in exam.questions):
        maximum = sum(eq.score for eq in exam.questions)
        return round(earned_points / maximum * exam.total_score, 2) if maximum > 0 else 0.0
    return round(correct_count / len(exam.questions) * exam.total_score, 2)
