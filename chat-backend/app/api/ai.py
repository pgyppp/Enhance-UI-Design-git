import json
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from ..services.ai_client import get_global_ai_client

router = APIRouter()

class ChatRequest(BaseModel):
    message: str
    model: str = "deepseek-r1:1.5b"

class ChatResponse(BaseModel):
    response: str
    model: str

@router.post("/chat", response_model=ChatResponse)
async def chat_with_ai(request: ChatRequest):
    try:
        client = get_global_ai_client()
        
        # 调用 AI 生成
        result = await client.generate(
            prompt=request.message,
            max_new_tokens=512,
            temperature=0.7
        )
        
        # 🔧 修复: 处理 JSON 字符串返回值
        try:
            # 尝试解析 JSON
            result_data = json.loads(result)
            
            # 检查是否有错误
            if result_data.get("error"):
                raise HTTPException(
                    status_code=500, 
                    detail=result_data.get("response", "Unknown error")
                )
            
            # 提取实际回复
            response_text = result_data.get("response", "")
            
        except json.JSONDecodeError:
            # 如果不是 JSON，直接使用字符串(兼容旧版本)
            response_text = result
        
        if not response_text:
            raise HTTPException(status_code=500, detail="Empty response from AI")
        
        return ChatResponse(
            response=response_text,
            model=request.model
        )
        
    except Exception as e:
        print(f"AI generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"AI error: {str(e)}")