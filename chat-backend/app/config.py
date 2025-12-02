from pydantic import BaseModel
import os

class Settings(BaseModel):
    # 数据库配置
    DATABASE_URL: str = os.getenv("DATABASE_URL", "mysql+pymysql://root:pgy20041122@127.0.0.1:3306/chat_db_web?charset=utf8mb4")
    
    # JWT 配置
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "change-this-secret-key-for-production")
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))  # 24 hours
    
    # Ollama 配置 (关键修改)
    # 使用 127.0.0.1 替代 localhost 以避免 Windows 下的解析问题
    OLLAMA_BASE_URL: str = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434")
    # 这里填写你截图里实际运行的模型名称
    OLLAMA_MODEL: str = os.getenv("OLLAMA_MODEL", "deepseek-r1:1.5b")
    
    # 文件上传路径
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "uploads")
    BACKEND_URL: str = os.getenv("BACKEND_URL", "http://localhost:8000")
    
    # 本地模型路径 (使用 Ollama 时这些不生效，但保留以兼容代码)
    MODEL_PATH: str = os.getenv("MODEL_PATH", "Qwen3-0.6B")
    
    # 开关：设置为 False 以使用 Ollama
    USE_LOCAL_MODEL: bool = os.getenv("USE_LOCAL_MODEL", "false").lower() == "true"
    
    DEVICE: str = os.getenv("DEVICE", "auto")  # auto, cpu, cuda

settings = Settings()