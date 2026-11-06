from marshmallow import Schema, fields, validate, EXCLUDE


class CreateAssignmentDto(Schema):
    title = fields.String(required=True, validate=validate.Length(min=3, max=255))
    description = fields.String(load_default='')
    due_at = fields.String(required=True)
    allow_late = fields.Boolean(load_default=True)
    targets = fields.List(fields.Dict(), required=False)


class SubmitAssignmentDto(Schema):
    file_url = fields.String(required=False, allow_none=True)
    answers = fields.Raw(required=False, allow_none=True)
    content = fields.String(required=False, allow_none=True)

    class Meta:
        unknown = EXCLUDE


class GradeSubmissionDto(Schema):
    submission_id = fields.Integer(required=True)
    total_score = fields.Float(required=True)
    feedback = fields.String(load_default='')

