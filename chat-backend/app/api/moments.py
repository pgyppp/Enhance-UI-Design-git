from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List, Optional
import shutil
import os
from ..database import get_db
from ..schemas.moment import MomentOut, MomentLikeOut, MomentCommentCreate, MomentCommentOut
from ..models.moment import Moment, MomentLike, MomentComment
from ..models.user import User
from ..utils.security import get_current_user

router = APIRouter()

@router.post("/", response_model=MomentOut, status_code=status.HTTP_201_CREATED)
async def create_moment(content: str = Form(...), image: Optional[UploadFile] = File(None), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """创建朋友圈"""
    image_url = None
    if image:
        upload_dir = "static/images"
        os.makedirs(upload_dir, exist_ok=True)
        file_location = f"{upload_dir}/{image.filename}"
        with open(file_location, "wb+") as file_object:
            shutil.copyfileobj(image.file, file_object)
        image_url = f"/{file_location}"

    db_moment = Moment(user_id=current_user.id, content=content, image_url=image_url)
    db.add(db_moment)
    db.commit()
    db.refresh(db_moment)
    return MomentOut(username=current_user.username, likes_count=db_moment.likes_count, comments_count=db_moment.comments_count, is_liked=False, **db_moment.__dict__)

@router.get("/", response_model=List[MomentOut])
async def get_moments(skip: int = 0, limit: int = 100, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """获取所有朋友圈"""
    moments_with_users = db.query(Moment, User.username).join(User, Moment.user_id == User.id).order_by(Moment.created_at.desc()).offset(skip).limit(limit).all()
    
    results = []
    for moment, username in moments_with_users:
        is_liked = db.query(MomentLike).filter(MomentLike.moment_id == moment.id, MomentLike.user_id == current_user.id).first() is not None
        results.append(MomentOut(username=username, likes_count=moment.likes_count, comments_count=moment.comments_count, is_liked=is_liked, id=moment.id, user_id=moment.user_id, content=moment.content, image_url=moment.image_url, created_at=moment.created_at))
    return results

@router.post("/{moment_id}/like", response_model=MomentLikeOut)
async def like_moment(moment_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """点赞朋友圈"""
    moment = db.query(Moment).filter(Moment.id == moment_id).first()
    if not moment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Moment not found")
    
    existing_like = db.query(MomentLike).filter(MomentLike.moment_id == moment_id, MomentLike.user_id == current_user.id).first()
    if existing_like:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Already liked this moment")
    
    db_like = MomentLike(moment_id=moment_id, user_id=current_user.id)
    db.add(db_like)
    db.commit()
    db.refresh(db_like)
    return db_like

@router.delete("/{moment_id}/like", status_code=status.HTTP_204_NO_CONTENT)
async def unlike_moment(moment_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """取消点赞朋友圈"""
    existing_like = db.query(MomentLike).filter(MomentLike.moment_id == moment_id, MomentLike.user_id == current_user.id).first()
    if not existing_like:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Like not found")
    
    db.delete(existing_like)
    db.commit()
    return

@router.post("/{moment_id}/comment", response_model=MomentCommentOut, status_code=status.HTTP_201_CREATED)
async def comment_moment(moment_id: int, comment: MomentCommentCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """评论朋友圈"""
    moment = db.query(Moment).filter(Moment.id == moment_id).first()
    if not moment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Moment not found")
    
    db_comment = MomentComment(moment_id=moment_id, user_id=current_user.id, content=comment.content)
    db.add(db_comment)
    db.commit()
    db.refresh(db_comment)
    return MomentCommentOut(username=current_user.username, **db_comment.__dict__)

@router.get("/{moment_id}/comments", response_model=List[MomentCommentOut])
async def get_moment_comments(moment_id: int, skip: int = 0, limit: int = 100, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """获取朋友圈评论"""
    comments = db.query(MomentComment, User.username).join(User, MomentComment.user_id == User.id).filter(MomentComment.moment_id == moment_id).order_by(MomentComment.created_at.desc()).offset(skip).limit(limit).all()
    return [MomentCommentOut(username=username, **comment.__dict__) for comment, username in comments]