from pydantic import BaseModel
from datetime import datetime

class RoomCreate(BaseModel):
    name: str
    description: str | None = None
    is_group: bool = False
    member_ids: list[int] | None = None

class RoomOut(BaseModel):
    id: int
    name: str
    description: str | None = None
    is_group: bool
    created_by: int
    created_at: datetime | None = None
    display_name: str | None = None
    display_avatar_url: str | None = None

    class Config:
        from_attributes = True
