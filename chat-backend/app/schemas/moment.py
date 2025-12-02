from pydantic import BaseModel
from datetime import datetime



class MomentOut(BaseModel):
    id: int
    user_id: int
    content: str
    image_url: str | None = None
    created_at: datetime | None = None
    username: str | None = None  # For displaying the author's username
    likes_count: int = 0
    comments_count: int = 0
    is_liked: bool = False

    class Config:
        from_attributes = True

class MomentLikeOut(BaseModel):
    id: int
    moment_id: int
    user_id: int
    created_at: datetime | None = None

    class Config:
        from_attributes = True

class MomentCommentCreate(BaseModel):
    content: str

class MomentCommentOut(BaseModel):
    id: int
    moment_id: int
    user_id: int
    content: str
    created_at: datetime | None = None
    username: str | None = None  # For displaying the author's username

    class Config:
        from_attributes = True