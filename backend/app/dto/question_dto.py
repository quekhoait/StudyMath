from marshmallow import Schema, fields, validate


class QuestionOptionDto(Schema):
    label = fields.String(required=True)
    content = fields.String(required=True)
    is_correct = fields.Boolean()


class CreateQuestionDto(Schema):
    content = fields.String(required=True, validate=validate.Length(min=3))
    type = fields.String(load_default='single', validate=validate.OneOf([
        'single', 'multiple', 'true_false', 'true_false_group', 'fill', 'short_answer', 'essay',
    ]))
    difficulty = fields.String(load_default='medium', validate=validate.OneOf(['easy', 'medium', 'hard', 'very_hard']))
    solution = fields.String(load_default='')
    subject_id = fields.Integer(required=False, allow_none=True)
    chapter_id = fields.Integer(required=False, allow_none=True)
    topic_id = fields.Integer(required=False, allow_none=True)
    options = fields.List(fields.Nested(QuestionOptionDto), required=False)

