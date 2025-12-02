from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from ..database import get_db
from ..schemas.friend import FriendRequest, FriendOut, UserSearchResult
from ..models.friend import Friendship
from ..models.user import User
from ..models.room import ChatRoom, RoomMember
from ..utils.security import get_current_user

router = APIRouter()

@router.get("/", response_model=list[FriendOut])
async def get_friends(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """获取当前用户的好友列表"""
    # 获取所有已接受的好友关系（双向）
    friendships = db.query(Friendship).filter(
        ((Friendship.user_id == current_user.id) | (Friendship.friend_id == current_user.id)),
        Friendship.status == "accepted"
    ).all()
    
    friend_ids = set()
    for f in friendships:
        if f.user_id == current_user.id:
            friend_ids.add(f.friend_id)
        else:
            friend_ids.add(f.user_id)
    
    friends = db.query(User).filter(User.id.in_(friend_ids)).all()
    
    # 添加好友关系状态
    result = []
    for friend in friends:
        friendship = db.query(Friendship).filter(
            ((Friendship.user_id == current_user.id) & (Friendship.friend_id == friend.id)) |
            ((Friendship.user_id == friend.id) & (Friendship.friend_id == current_user.id))
        ).first()
        
        friend_dict = {
            "id": friend.id,
            "username": friend.username,
            "email": friend.email,
            "avatar_url": friend.avatar_url,
            "status": friend.status,
            "friendship_status": friendship.status if friendship else None,
            "created_at": friend.created_at
        }
        result.append(FriendOut(**friend_dict))
    
    return result

@router.post("/request", response_model=dict)
async def add_friend(request: FriendRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """发送好友请求"""
    if request.friend_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot add yourself as friend")
    
    friend = db.query(User).filter(User.id == request.friend_id).first()
    if not friend:
        raise HTTPException(status_code=404, detail="User not found")
    
    # 检查是否已经是好友
    existing = db.query(Friendship).filter(
        ((Friendship.user_id == current_user.id) & (Friendship.friend_id == request.friend_id)) |
        ((Friendship.user_id == request.friend_id) & (Friendship.friend_id == current_user.id))
    ).first()
    
    if existing:
        if existing.status == "accepted":
            raise HTTPException(status_code=400, detail="Already friends")
        elif existing.status == "pending":
            raise HTTPException(status_code=400, detail="Friend request already sent")
        elif existing.status == "blocked":
            raise HTTPException(status_code=400, detail="User is blocked")
    
    # 创建好友请求（自动接受，简化流程）
    friendship = Friendship(
        user_id=current_user.id,
        friend_id=request.friend_id,
        status="accepted"  # 简化：直接接受，不经过请求流程
    )
    db.add(friendship)
    db.commit()
    
    return {"message": "Friend added successfully", "friend_id": request.friend_id}

@router.get("/search", response_model=list[UserSearchResult])
async def search_users(
    q: str = Query(..., description="Search query (username or email)"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """搜索用户"""
    if len(q) < 2:
        return []
    
    users = db.query(User).filter(
        (User.username.like(f"%{q}%")) | (User.email.like(f"%{q}%"))
    ).filter(User.id != current_user.id).limit(20).all()
    
    result = []
    for user in users:
        # 检查是否是好友
        friendship = db.query(Friendship).filter(
            ((Friendship.user_id == current_user.id) & (Friendship.friend_id == user.id)) |
            ((Friendship.user_id == user.id) & (Friendship.friend_id == current_user.id))
        ).first()
        
        user_dict = {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "avatar_url": user.avatar_url,
            "status": user.status,
            "is_friend": friendship is not None and friendship.status == "accepted",
            "friendship_status": friendship.status if friendship else None
        }
        result.append(UserSearchResult(**user_dict))
    
    return result

@router.delete("/{friend_id}")
async def remove_friend(friend_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """删除好友"""
    friendship = db.query(Friendship).filter(
        ((Friendship.user_id == current_user.id) & (Friendship.friend_id == friend_id)) |
        ((Friendship.user_id == friend_id) & (Friendship.friend_id == current_user.id))
    ).first()
    
    if not friendship:
        raise HTTPException(status_code=404, detail="Friendship not found")
    
    db.delete(friendship)
    db.commit()
    
    return {"message": "Friend removed successfully"}

@router.post("/{friend_id}/chat", response_model=dict)
async def create_private_chat(friend_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """与好友创建私聊房间"""
    # 检查是否是好友
    friendship = db.query(Friendship).filter(
        ((Friendship.user_id == current_user.id) & (Friendship.friend_id == friend_id)) |
        ((Friendship.user_id == friend_id) & (Friendship.friend_id == current_user.id)),
        Friendship.status == "accepted"
    ).first()
    
    if not friendship:
        raise HTTPException(status_code=403, detail="Not friends")
    
    friend = db.query(User).filter(User.id == friend_id).first()
    if not friend:
        raise HTTPException(status_code=404, detail="Friend not found")
    
    # 查找是否已有私聊房间
    existing_rooms = db.query(ChatRoom).join(RoomMember, RoomMember.room_id == ChatRoom.id).filter(
        RoomMember.user_id == current_user.id,
        ChatRoom.is_group == False
    ).all()
    
    for room in existing_rooms:
        members = db.query(RoomMember).filter(RoomMember.room_id == room.id).all()
        member_ids = {m.user_id for m in members}
        if len(member_ids) == 2 and friend_id in member_ids and current_user.id in member_ids:
            return {"room_id": room.id, "exists": True}
    
    # 创建新的私聊房间
    room = ChatRoom(
        name=friend.username,
        description=f"与 {friend.username} 的私聊",
        is_group=False,
        created_by=current_user.id
    )
    db.add(room)
    db.commit()
    db.refresh(room)
    
    # 添加两个用户为成员
    member1 = RoomMember(room_id=room.id, user_id=current_user.id, role="member")
    member2 = RoomMember(room_id=room.id, user_id=friend_id, role="member")
    db.add(member1)
    db.add(member2)
    db.commit()
    
    return {"room_id": room.id, "exists": False}
