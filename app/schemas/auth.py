from pydantic import BaseModel, EmailStr, Field, field_validator


class RegisterRequest(BaseModel):
    email: EmailStr = Field(..., description="User's email address")
    password: str = Field(min_length=8, max_length=64, description="User's password")

    @field_validator("password")
    @classmethod
    def password_bcrypt_byte_limit(cls, value: str) -> str:
        # bcrypt accepts max 72 bytes; this avoids backend 500s on unicode-heavy passwords.
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password must be at most 72 bytes in UTF-8")
        return value

class LoginRequest(BaseModel):
    email : EmailStr = Field(..., description="User's email address")
    password : str

class TokenResponse(BaseModel):
    access_token : str = Field(..., description="Access token")
    token_type : str = "bearer"

