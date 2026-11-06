from marshmallow import Schema, fields, EXCLUDE


class PaginationQueryDto(Schema):
    page = fields.Integer(load_default=1)
    per_page = fields.Integer(load_default=10)
    grade = fields.Integer(required=False)
    type = fields.String(required=False)
    difficulty = fields.String(required=False)
    topic_id = fields.Integer(required=False)
    scope = fields.String(required=False)
    status = fields.String(required=False)

    class Meta:
        unknown = EXCLUDE

