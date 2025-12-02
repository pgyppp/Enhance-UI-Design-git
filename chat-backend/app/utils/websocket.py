# websocket.py 
# 处理 WebSocket 连接、消息传递、广播等
from typing import List, Dict, Set
from starlette.websockets import WebSocket
from sqlalchemy.orm import Session
from ..models.room import RoomMember

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []
        self.user_connections: Dict[int, Set[WebSocket]] = {}
        self.user_rooms: Dict[int, Set[int]] = {}  # user_id -> set of room_ids

    async def connect(self, websocket: WebSocket, user_id: int, db: Session):
        await websocket.accept()
        self.active_connections.append(websocket)
        if user_id not in self.user_connections:
            self.user_connections[user_id] = set()
        self.user_connections[user_id].add(websocket)
        
        # 获取用户加入的所有房间
        memberships = db.query(RoomMember).filter(RoomMember.user_id == user_id).all()
        self.user_rooms[user_id] = {m.room_id for m in memberships}

    def disconnect(self, websocket: WebSocket, user_id: int) -> bool:
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        if user_id in self.user_connections:
            connections = self.user_connections[user_id]
            if websocket in connections:
                connections.remove(websocket)
            if not connections:
                del self.user_connections[user_id]
            else:
                return True
        if user_id in self.user_rooms:
            del self.user_rooms[user_id]
        return False

    async def send_personal_message(self, message: str, user_id: int):
        if user_id in self.user_connections:
            for connection in list(self.user_connections[user_id]):
                await connection.send_text(message)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            await connection.send_text(message)
    
    async def broadcast_to_room(self, message: str, room_id: int, db: Session, exclude_user_id: int | None = None):
        # 获取房间所有成员
        members = db.query(RoomMember).filter(RoomMember.room_id == room_id).all()
        for member in members:
            if exclude_user_id and member.user_id == exclude_user_id:
                continue
            if member.user_id in self.user_connections:
                for connection in list(self.user_connections[member.user_id]):
                    try:
                        await connection.send_text(message)
                    except Exception as e:
                        # 如果连接已断开，移除它
                        print(f"Error sending message to user {member.user_id}: {e}")
                        self.user_connections[member.user_id].discard(connection)
                if not self.user_connections[member.user_id]:
                    del self.user_connections[member.user_id]

# 创建全局单例
manager = ConnectionManager()