from pydantic import BaseModel

class AIChatRequest(BaseModel):
    message: str
    model: str = "llama2"

class AIChatResponse(BaseModel):
    response: str
    model: str