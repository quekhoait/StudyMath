from marshmallow import Schema, fields, validate


class RegisterRequestDto(Schema):
    name = fields.String(required=True, validate=validate.Length(min=2, max=150))
    email = fields.Email(required=True)
    password = fields.String(required=True, validate=validate.Length(min=6))
    role = fields.String(load_default='student', validate=validate.OneOf(['student', 'teacher', 'admin']))


class LoginRequestDto(Schema):
    email = fields.Email(required=True)
    password = fields.String(required=True)


class GoogleAuthRequestDto(Schema):
    credential = fields.String(required=True)


class UpdateProfileRequestDto(Schema):
    name = fields.String(required=False, validate=validate.Length(min=2, max=150))
    avatar = fields.String(required=False)
    current_password = fields.String(required=False)
    new_password = fields.String(required=False, validate=validate.Length(min=6))

