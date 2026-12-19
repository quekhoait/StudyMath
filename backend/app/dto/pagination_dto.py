from marshmallow import Schema, fields, validate, EXCLUDE


class PaginationQueryDto(Schema):
    page = fields.Integer(load_default=1, validate=validate.Range(min=1))
    per_page = fields.Integer(load_default=10, validate=validate.Range(min=1, max=100))
    grade = fields.Integer(required=False)
    type = fields.String(required=False)
    difficulty = fields.String(required=False)
    topic_id = fields.Integer(required=False)
    scope = fields.String(required=False)
    view = fields.String(required=False)
    status = fields.String(required=False)

    class Meta:
        unknown = EXCLUDE


