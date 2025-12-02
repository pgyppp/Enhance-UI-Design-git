from pydantic import BaseModel, EmailStr

class UserCreate(BaseModel):
    username: str
    password: str
    email: EmailStr | None = None
    avatar_url: str | None = None

class UserOut(BaseModel):
    id: int
    username: str
    email: EmailStr | None = None
    avatar_url: str | None = None
    status: str | None = None

    class Config:
        from_attributes = True

class UserUpdate(BaseModel):
    username: str | None = None
    email: EmailStr | None = None
    avatar_url: str | None = None