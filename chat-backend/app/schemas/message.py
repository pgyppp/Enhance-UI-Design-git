from pydantic import BaseModel
from datetime import datetime

class MessageCreate(BaseModel):
    room_id: int
    content: str
    message_type: str = "text"
    file_url: str | None = None

class MessageUpdate(BaseModel):
    content: str

class MessageOut(BaseModel):
    id: int
    room_id: int
    sender_id: int
    content: str
    message_type: str
    file_url: str | None = None
    created_at: datetime | None = None
    sender_username: str | None = None
    sender_avatar_url: str | None = None

    class Config:
        from_attributes = True