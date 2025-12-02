from fastapi import APIRouter
from .auth import router as auth_router
from .rooms import router as rooms_router
from .messages import router as messages_router
from .ai import router as ai_router
from .upload import router as upload_router
from .friends import router as friends_router
from .moments import router as moments_router

api_router = APIRouter()
api_router.include_router(auth_router, prefix="/api/auth", tags=["auth"])
api_router.include_router(rooms_router, prefix="/api/rooms", tags=["rooms"])
api_router.include_router(messages_router, prefix="/api/messages", tags=["messages"])
api_router.include_router(ai_router, prefix="/api/ai", tags=["ai"])
api_router.include_router(upload_router, prefix="/api/upload", tags=["upload"])
api_router.include_router(friends_router, prefix="/api/friends", tags=["friends"])
api_router.include_router(moments_router, prefix="/api/moments", tags=["moments"])