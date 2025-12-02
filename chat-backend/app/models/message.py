from sqlalchemy import Column, Integer, Text, String, Enum, TIMESTAMP
from sqlalchemy.sql import func
from ..database import Base

class Message(Base):
    __tablename__ = "messages"
    id = Column(Integer, primary_key=True, index=True)
    room_id = Column(Integer, nullable=False, index=True)
    sender_id = Column(Integer, nullable=False, index=True)
    content = Column(Text, nullable=False)
    message_type = Column(Enum("text", "image", "file", name="message_type"), default="text")
    file_url = Column(String(255))
    created_at = Column(TIMESTAMP, server_default=func.now())