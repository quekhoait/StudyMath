from marshmallow import Schema, fields, validate, EXCLUDE


class CreateExamDto(Schema):
    class Meta:
        unknown = EXCLUDE

    title = fields.String(required=True, validate=validate.Length(min=3, max=255))
    description = fields.String(load_default='')
    grade = fields.Integer(load_default=9, validate=validate.OneOf([6, 7, 8, 9]))
    duration_minutes = fields.Integer(load_default=45)
    total_score = fields.Float(load_default=10.0)
    difficulty = fields.String(load_default='medium', validate=validate.OneOf(['easy', 'medium', 'hard', 'very_hard']))
    type = fields.String(load_default='test', validate=validate.OneOf(['test', 'practice', 'assignment']))
    pdf_url = fields.String(required=False, allow_none=True)
    show_solution_mode = fields.String(load_default='after_submit', validate=validate.OneOf(['during', 'after_submit', 'never']))
    visibility = fields.String(required=False, allow_none=True)
    shared_emails = fields.String(required=False, allow_none=True)
    questions = fields.List(fields.Dict(), required=False)
    essay_questions = fields.List(fields.Dict(), required=False)


class SubmitExamDto(Schema):
    answers = fields.Dict(load_default={})  # {question_id: answer_value}
    file_url = fields.String(required=False, allow_none=True)  # File PDF bài làm của học sinh

