from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..schemas.message import MessageCreate, MessageOut, MessageUpdate
from ..models.message import Message
from ..models.room import RoomMember, RoomRead
from ..models.user import User
from ..utils.security import get_current_user
from ..utils.websocket import manager
import json

router = APIRouter()


def build_message_response(message: Message, sender: User | None) -> MessageOut:
    return MessageOut(
        id=message.id,
        room_id=message.room_id,
        sender_id=message.sender_id,
        content=message.content,
        message_type=message.message_type,
        file_url=message.file_url,
        created_at=message.created_at,
        sender_username=sender.username if sender else None,
        sender_avatar_url=sender.avatar_url if sender else None,
    )


@router.post("", response_model=MessageOut)
async def send_message(message: MessageCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    member = db.query(RoomMember).filter(RoomMember.room_id == message.room_id, RoomMember.user_id == current_user.id).first()
    if not member:
        raise HTTPException(status_code=403, detail="Forbidden")
    m = Message(room_id=message.room_id, sender_id=current_user.id, content=message.content, message_type=message.message_type, file_url=message.file_url)
    db.add(m)
    db.commit()
    db.refresh(m)
    
    response_payload = build_message_response(m, current_user)
    
    # 通过WebSocket广播消息
    message_data = {
        "type": "new_message",
        "message": {
            **response_payload.model_dump()
        }
    }
    try:
        await manager.broadcast_to_room(json.dumps(message_data), message.room_id, db, exclude_user_id=current_user.id)
    except Exception:
        pass
    
    return response_payload

@router.put("/{message_id}", response_model=MessageOut)
async def update_message(message_id: int, payload: MessageUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    message_db = db.query(Message).filter(Message.id == message_id).first()
    if not message_db:
        raise HTTPException(status_code=404, detail="Message not found")
    if message_db.sender_id != current_user.id:
        raise HTTPException(status_code=403, detail="Cannot edit another user's message")
    if message_db.message_type != "text":
        raise HTTPException(status_code=400, detail="Only text messages can be edited")
    if not payload.content.strip():
        raise HTTPException(status_code=400, detail="Content cannot be empty")

    message_db.content = payload.content
    db.add(message_db)
    db.commit()
    db.refresh(message_db)

    response_payload = build_message_response(message_db, current_user)
    try:
        await manager.broadcast_to_room(
            json.dumps({"type": "message_updated", "message": response_payload.model_dump()}),
            message_db.room_id,
            db,
        )
    except Exception:
        pass
    return response_payload

@router.delete("/{message_id}")
async def recall_message(message_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    message_db = db.query(Message).filter(Message.id == message_id).first()
    if not message_db:
        raise HTTPException(status_code=404, detail="Message not found")
    if message_db.sender_id != current_user.id:
        raise HTTPException(status_code=403, detail="Cannot recall another user's message")

    room_id = message_db.room_id
    db.delete(message_db)
    db.commit()

    try:
        await manager.broadcast_to_room(
            json.dumps({"type": "message_recalled", "message_id": message_id, "room_id": room_id}),
            room_id,
            db,
        )
    except Exception:
        pass
    return {"message": "Message recalled"}

@router.get("/rooms/{room_id}", response_model=list[MessageOut])
async def get_room_messages(room_id: int, page: int = 1, size: int = 20, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    member = db.query(RoomMember).filter(RoomMember.room_id == room_id, RoomMember.user_id == current_user.id).first()
    if not member:
        raise HTTPException(status_code=403, detail="Forbidden")
    q = (
        db.query(Message, User)
        .join(User, User.id == Message.sender_id)
        .filter(Message.room_id == room_id)
        .order_by(Message.id.desc())
        .offset((page - 1) * size)
        .limit(size)
        .all()
    )
    formatted_messages = [build_message_response(message, sender) for message, sender in q]
    # 将该房间消息标记为已读（更新至当前批次的最大ID）
    if formatted_messages:
        max_id = max(m.id for m in formatted_messages)
        rr = db.query(RoomRead).filter(RoomRead.room_id == room_id, RoomRead.user_id == current_user.id).first()
        if not rr:
            rr = RoomRead(room_id=room_id, user_id=current_user.id, last_read_message_id=max_id)
        else:
            rr.last_read_message_id = max(rr.last_read_message_id or 0, max_id)
        db.add(rr)
        db.commit()
    return list(reversed(formatted_messages))

@router.post("/rooms/{room_id}/read")
async def mark_room_read(room_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    member = db.query(RoomMember).filter(RoomMember.room_id == room_id, RoomMember.user_id == current_user.id).first()
    if not member:
        raise HTTPException(status_code=403, detail="Forbidden")
    latest = db.query(Message).filter(Message.room_id == room_id).order_by(Message.id.desc()).first()
    max_id = latest.id if latest else 0
    rr = db.query(RoomRead).filter(RoomRead.room_id == room_id, RoomRead.user_id == current_user.id).first()
    if not rr:
        rr = RoomRead(room_id=room_id, user_id=current_user.id, last_read_message_id=max_id)
    else:
        rr.last_read_message_id = max_id
    db.add(rr)
    db.commit()
    return {"room_id": room_id, "last_read_message_id": max_id}

@router.get("/unread_counts")
async def get_unread_counts(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rooms = (
        db.query(RoomMember.room_id)
        .filter(RoomMember.user_id == current_user.id)
        .all()
    )
    result = []
    for (room_id,) in rooms:
        rr = db.query(RoomRead).filter(RoomRead.room_id == room_id, RoomRead.user_id == current_user.id).first()
        last_read = rr.last_read_message_id if rr else 0
        count = db.query(Message).filter(Message.room_id == room_id, Message.id > last_read).count()
        result.append({"room_id": room_id, "unread": count})
    return result
