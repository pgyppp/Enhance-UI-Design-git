from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..schemas.room import RoomCreate, RoomOut
from ..models.room import ChatRoom, RoomMember
from ..models.user import User
from ..utils.security import get_current_user

router = APIRouter()

@router.post("", response_model=RoomOut)
async def create_room(room: RoomCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    r = ChatRoom(name=room.name, description=room.description, is_group=room.is_group, created_by=current_user.id)
    db.add(r)
    db.commit()
    db.refresh(r)

    # 添加创建者为管理员
    creator_member = RoomMember(room_id=r.id, user_id=current_user.id, role="admin")
    db.add(creator_member)

    # 批量添加成员
    member_ids = room.member_ids or []
    unique_member_ids = {member_id for member_id in member_ids if member_id != current_user.id}
    if unique_member_ids:
        valid_members = db.query(User).filter(User.id.in_(unique_member_ids)).all()
        for member in valid_members:
            db.add(RoomMember(room_id=r.id, user_id=member.id, role="member"))

    db.commit()
    return r

@router.get("", response_model=list[RoomOut])
async def get_user_rooms(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rooms = (
        db.query(ChatRoom)
        .join(RoomMember, RoomMember.room_id == ChatRoom.id)
        .filter(RoomMember.user_id == current_user.id)
        .order_by(ChatRoom.created_at.desc())
        .all()
    )

    result: list[RoomOut] = []
    for r in rooms:
        display_name = r.name
        display_avatar_url = None
        if not r.is_group:
            members = db.query(RoomMember).filter(RoomMember.room_id == r.id).all()
            other_member = next((m for m in members if m.user_id != current_user.id), None)
            if other_member:
                other_user = db.query(User).filter(User.id == other_member.user_id).first()
                if other_user:
                    display_name = other_user.username
                    display_avatar_url = other_user.avatar_url
        result.append(
            RoomOut(
                id=r.id,
                name=r.name,
                description=r.description,
                is_group=r.is_group,
                created_by=r.created_by,
                created_at=r.created_at,
                display_name=display_name,
                display_avatar_url=display_avatar_url,
            )
        )
    return result

@router.post("/{room_id}/join")
async def join_room(room_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    room = db.query(ChatRoom).filter(ChatRoom.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    existing = db.query(RoomMember).filter(RoomMember.room_id == room_id, RoomMember.user_id == current_user.id).first()
    if existing:
        return {"joined": True}
    m = RoomMember(room_id=room_id, user_id=current_user.id)
    db.add(m)
    db.commit()
    return {"joined": True}
