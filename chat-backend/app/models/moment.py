from sqlalchemy import Column, Integer, Text, String, TIMESTAMP, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from sqlalchemy.ext.hybrid import hybrid_property
from ..database import Base

class Moment(Base):
    __tablename__ = "moments"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    content = Column(Text, nullable=False)
    image_url = Column(String(255), nullable=True)
    created_at = Column(TIMESTAMP, server_default=func.now())

    likes = relationship("MomentLike", backref="moment", lazy="dynamic", cascade="all, delete-orphan")
    comments = relationship("MomentComment", backref="moment", lazy="dynamic", cascade="all, delete-orphan")

    @hybrid_property
    def likes_count(self):
        return self.likes.count()

    @hybrid_property
    def comments_count(self):
        return self.comments.count()

class MomentLike(Base):
    __tablename__ = "moment_likes"
    id = Column(Integer, primary_key=True, index=True)
    moment_id = Column(Integer, ForeignKey("moments.id"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    created_at = Column(TIMESTAMP, server_default=func.now())

class MomentComment(Base):
    __tablename__ = "moment_comments"
    id = Column(Integer, primary_key=True, index=True)
    moment_id = Column(Integer, ForeignKey("moments.id"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    content = Column(Text, nullable=False)
    created_at = Column(TIMESTAMP, server_default=func.now())