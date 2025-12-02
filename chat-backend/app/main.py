from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from .api import api_router
from .database import Base, engine, get_db
from .utils.websocket import manager
from .utils.security import get_current_user
from .models.user import User
import logging
import json
from starlette.middleware.base import BaseHTTPMiddleware

app = FastAPI(title="Chat Backend API", version="1.0.0")

# 允许本机与局域网前端地址访问
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://192.168.3.1:3000",
    "http://192.168.3.1:5173",
]
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=False, allow_methods=["*"], allow_headers=["*"])

Base.metadata.create_all(bind=engine)

app.include_router(api_router)

# 配置日志
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# 🔧 修复：使用 BaseHTTPMiddleware 正确处理请求体
class LoggingMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # 对于 OPTIONS 和 GET 请求，直接跳过 body 读取
        if request.method in ["OPTIONS", "GET", "HEAD", "DELETE"]:
            logger.info(f"Request: {request.method} {request.url.path}")
            response = await call_next(request)
            logger.info(f"Response: {response.status_code} for {request.url.path}")
            return response
        
        # 对于 POST/PUT/PATCH 请求，读取 body
        try:
            body_bytes = await request.body()
            body_text = body_bytes.decode("utf-8", "ignore") if body_bytes else ""
            
            # 截断过长的 body（密码等敏感信息）
            if len(body_text) > 500:
                body_text = body_text[:500] + "..."
            
            logger.info(f"Request: {request.method} {request.url.path} Body: {body_text}")
        except Exception as e:
            logger.warning(f"Request: {request.method} {request.url.path} (body read error: {e})")
        
        response = await call_next(request)
        logger.info(f"Response: {response.status_code} for {request.url.path}")
        
        return response

# 添加日志中间件
app.add_middleware(LoggingMiddleware)

@app.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: int):
    db = next(get_db())
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        await websocket.close(code=1008)
        db.close()
        return

    await manager.connect(websocket, user_id, db)
    
    # 用户上线
    user.status = "online"
    db.add(user)
    db.commit()
    await manager.broadcast(json.dumps({
        "type": "status_update",
        "user_id": user.id,
        "status": "online"
    }))

    try:
        while True:
            data = await websocket.receive_text()
            # 可以处理接收到的消息
            await manager.broadcast(data)
    except WebSocketDisconnect:
        pass
    finally:
        still_connected = manager.disconnect(websocket, user_id)
        if not still_connected:
            user = db.query(User).filter(User.id == user_id).first()
            if user:
                user.status = "offline"
                db.add(user)
                db.commit()
                try:
                    await manager.broadcast(json.dumps({
                        "type": "status_update",
                        "user_id": user.id,
                        "status": "offline"
                    }))
                except Exception as exc:
                    logger.warning(f"Broadcast status update failed: {exc}")
        db.close()

@app.get("/")
async def root():
    return {"message": "Chat Backend API is running", "version": "1.0.0"}

@app.get("/health")
async def health():
    return {"status": "healthy"}
