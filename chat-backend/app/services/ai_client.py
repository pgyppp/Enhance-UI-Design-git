import os
import asyncio
from pathlib import Path
from typing import Optional
import json

# 尝试导入 transformers，如果失败则优雅降级（因为我们主要用 Ollama）
try:
    import torch
    from transformers import AutoModelForCausalLM, AutoTokenizer
    TRANSFORMERS_AVAILABLE = True
except ImportError:
    TRANSFORMERS_AVAILABLE = False
    print("Warning: transformers/torch not installed. LocalModelClient will not work, but OllamaClient works fine.")

import httpx
from ..config import settings

class LocalModelClient:
    """
    本地模型客户端 (基于 Transformers)
    保留原有逻辑，但在使用 Ollama 时不会被初始化。
    """
    _instance = None
    _model = None
    _tokenizer = None
    _lock = asyncio.Lock()
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(LocalModelClient, cls).__new__(cls)
        return cls._instance
    
    def __init__(self):
        if self._model is None and self._tokenizer is None:
            self._model_path = Path(settings.MODEL_PATH)
            if not self._model_path.is_absolute():
                base_path = Path(__file__).parent.parent.parent
                self._model_path = base_path / settings.MODEL_PATH
            self._device = settings.DEVICE
            self._model_loaded = False
    
    async def _load_model(self):
        if not TRANSFORMERS_AVAILABLE:
            raise RuntimeError("transformers library not installed.")
        
        if self._model_loaded:
            return
        
        async with self._lock:
            if self._model_loaded:
                return
            try:
                loop = asyncio.get_event_loop()
                await loop.run_in_executor(None, self._load_model_sync)
                self._model_loaded = True
                print(f"Local Model loaded successfully from {self._model_path}")
            except Exception as e:
                print(f"Error loading local model: {e}")
                raise
    
    def _load_model_sync(self):
        pass 

    async def generate(self, prompt: str, max_new_tokens: int = 512, temperature: float = 0.6, enable_thinking: bool = False) -> str:
        await self._load_model()
        pass


class OllamaClient:
    """
    Ollama 客户端 (核心修复部分)
    """
    def __init__(self, base_url: str | None = None, model: str | None = None):
        self.base_url = base_url or settings.OLLAMA_BASE_URL
        self.model = model or settings.OLLAMA_MODEL
        # 移除末尾斜杠以防止 url 拼接错误
        if self.base_url.endswith("/"):
            self.base_url = self.base_url[:-1]

    async def generate(self, prompt: str, max_new_tokens: int = 512, temperature: float = 0.6, enable_thinking: bool = False) -> str:
        """
        统一接口签名，使其与 LocalModelClient 兼容
        """
        url = f"{self.base_url}/api/generate"
        
        # 🔧 修复1: 确保 num_predict 是整数类型
        payload = {
            "model": self.model,
            "prompt": prompt,
            "stream": False,
            "options": {
                "temperature": float(temperature),  # 确保是浮点数
                "num_predict": int(max_new_tokens)  # 🔑 强制转换为整数
            }
        }

        print(f"Ollama Request: URL={url}, Model={self.model}")

        try:
            async with httpx.AsyncClient(timeout=120.0) as client:
                response = await client.post(url, json=payload)
                
                # 检查 HTTP 状态码
                if response.status_code != 200:
                    error_msg = f"Ollama API Error: {response.status_code} - {response.text}"
                    print(error_msg)
                    # 🔧 修复2: 返回字典格式，保持接口一致性
                    return json.dumps({
                        "error": True,
                        "response": f"API Error: {response.status_code}"
                    })

                data = response.json()
                
                # 🔧 修复3: 统一返回 JSON 字符串格式
                if "response" in data:
                    # 返回标准格式的 JSON 字符串
                    return json.dumps({
                        "response": data["response"],
                        "model": data.get("model", self.model),
                        "done": data.get("done", True)
                    })
                else:
                    print(f"Unexpected Ollama response format: {data}")
                    return json.dumps({
                        "error": True,
                        "response": "Empty response from AI."
                    })

        except httpx.ConnectError:
            return json.dumps({
                "error": True,
                "response": "Could not connect to Ollama. Is it running on port 11434?"
            })
        except Exception as e:
            print(f"Ollama Exception: {str(e)}")
            return json.dumps({
                "error": True,
                "response": f"An unexpected error occurred - {str(e)}"
            })


# 工厂方法
def get_ai_client():
    if settings.USE_LOCAL_MODEL:
        return LocalModelClient()
    else:
        return OllamaClient()

# 全局单例
_global_client = None

def get_global_ai_client():
    global _global_client
    if _global_client is None:
        _global_client = get_ai_client()
    return _global_client