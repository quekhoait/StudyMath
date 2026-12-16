from dataclasses import dataclass, asdict
from typing import Optional
from marshmallow import Schema, fields, validate, EXCLUDE, post_load


@dataclass
class RegisterDto:
    name: str
    email: str
    password: str
    otp: Optional[str] = None
    password_confirmation: Optional[str] = None
    role: str = 'student'

    def to_dict(self):
        return asdict(self)


@dataclass
class SendOtpDto:
    email: str
    purpose: Optional[str] = 'register'

    def to_dict(self):
        return asdict(self)


@dataclass
class VerifyOtpDto:
    email: str
    otp: str

    def to_dict(self):
        return asdict(self)


@dataclass
class LoginDto:
    email: str
    password: str
    role: Optional[str] = None

    def to_dict(self):
        return asdict(self)


@dataclass
class GoogleAuthDto:
    credential: str
    role: Optional[str] = None

    def to_dict(self):
        return asdict(self)


@dataclass
class UserProfileDto:
    name: Optional[str] = None
    avatar: Optional[str] = None
    current_password: Optional[str] = None
    new_password: Optional[str] = None
    gemini_api_key: Optional[str] = None
    ai_provider: Optional[str] = None
    groq_api_key: Optional[str] = None

    def to_dict(self):
        return asdict(self)


class RegisterRequestDto(Schema):
    class Meta:
        unknown = EXCLUDE

    name = fields.String(required=True, validate=validate.Length(min=2, max=150))
    email = fields.Email(required=True)
    password = fields.String(required=True, validate=validate.Length(min=6))
    password_confirmation = fields.String(required=False)
    # Bảo mật phân quyền: Không cho phép tự đăng ký vai trò 'admin' từ API công khai
    role = fields.String(load_default='student', validate=validate.OneOf(['student', 'teacher']))
    otp = fields.String(required=False)

    @post_load
    def make_dto(self, data, **kwargs):
        return RegisterDto(**data)


class SendOtpRequestDto(Schema):
    class Meta:
        unknown = EXCLUDE

    email = fields.Email(required=True)
    purpose = fields.String(load_default='register')

    @post_load
    def make_dto(self, data, **kwargs):
        return SendOtpDto(**data)


@dataclass
class VerifyEmailDto:
    email: str
    otp: str

    def to_dict(self):
        return asdict(self)


@dataclass
class ResendOTPDto:
    email: str

    def to_dict(self):
        return asdict(self)


class VerifyEmailRequestDto(Schema):
    class Meta:
        unknown = EXCLUDE

    email = fields.Email(required=True)
    otp = fields.String(required=True, validate=validate.Length(min=4, max=10))

    @post_load
    def make_dto(self, data, **kwargs):
        return VerifyEmailDto(**data)


class ResendOTPRequestDto(Schema):
    class Meta:
        unknown = EXCLUDE

    email = fields.Email(required=True)

    @post_load
    def make_dto(self, data, **kwargs):
        return ResendOTPDto(**data)


class UserResponseDto(Schema):
    class Meta:
        unknown = EXCLUDE

    id = fields.Integer(required=False)
    name = fields.String(required=False)
    email = fields.Email(required=False)
    role = fields.String(required=False)
    avatar = fields.String(required=False)
    email_verified = fields.Boolean(required=False)
    verified = fields.Boolean(required=False)
    message = fields.String(required=False)


class LoginRequestDto(Schema):
    class Meta:
        unknown = EXCLUDE

    email = fields.Email(required=True)
    password = fields.String(required=True)
    role = fields.String(required=False, validate=validate.OneOf(['student', 'teacher', 'admin']))

    @post_load
    def make_dto(self, data, **kwargs):
        return LoginDto(**data)


class GoogleAuthRequestDto(Schema):
    class Meta:
        unknown = EXCLUDE

    credential = fields.String(required=True)
    # Bảo mật phân quyền: Không cho phép tự gán vai trò 'admin' qua Google OAuth
    role = fields.String(required=False, validate=validate.OneOf(['student', 'teacher']))

    @post_load
    def make_dto(self, data, **kwargs):
        return GoogleAuthDto(**data)


class UpdateProfileRequestDto(Schema):
    class Meta:
        unknown = EXCLUDE

    name = fields.String(required=False, validate=validate.Length(min=2, max=150))
    avatar = fields.String(required=False)
    current_password = fields.String(required=False, allow_none=True)
    new_password = fields.String(required=False, allow_none=True, validate=validate.Length(min=6))
    gemini_api_key = fields.String(required=False, allow_none=True)
    ai_provider = fields.String(required=False, allow_none=True, validate=validate.OneOf(['gemini', 'groq']))
    groq_api_key = fields.String(required=False, allow_none=True)

    @post_load
    def make_dto(self, data, **kwargs):
        return UserProfileDto(**data)

