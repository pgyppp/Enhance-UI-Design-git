from pydantic import BaseModel
from datetime import datetime

class FriendRequest(BaseModel):
    friend_id: int

class FriendOut(BaseModel):
    id: int
    username: str
    email: str | None = None
    avatar_url: str | None = None
    status: str | None = None
    friendship_status: str | None = None
    created_at: datetime | None = None

    class Config:
        from_attributes = True

class UserSearchResult(BaseModel):
    id: int
    username: str
    email: str | None = None
    avatar_url: str | None = None
    status: str | None = None
    is_friend: bool = False
    friendship_status: str | None = None

    class Config:
        from_attributes = True

