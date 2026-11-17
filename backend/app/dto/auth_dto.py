from marshmallow import Schema, fields, validate, EXCLUDE


class RegisterRequestDto(Schema):
    class Meta:
        unknown = EXCLUDE

    name = fields.String(required=True, validate=validate.Length(min=2, max=150))
    email = fields.Email(required=True)
    password = fields.String(required=True, validate=validate.Length(min=6))
    password_confirmation = fields.String(required=False)
    role = fields.String(load_default='student', validate=validate.OneOf(['student', 'teacher', 'admin']))


class LoginRequestDto(Schema):
    class Meta:
        unknown = EXCLUDE

    email = fields.Email(required=True)
    password = fields.String(required=True)
    role = fields.String(required=False, validate=validate.OneOf(['student', 'teacher', 'admin']))


class GoogleAuthRequestDto(Schema):
    credential = fields.String(required=True)


class UpdateProfileRequestDto(Schema):
    name = fields.String(required=False, validate=validate.Length(min=2, max=150))
    avatar = fields.String(required=False)
    current_password = fields.String(required=False)
    new_password = fields.String(required=False, validate=validate.Length(min=6))

