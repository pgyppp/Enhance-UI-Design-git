# Chat Backend API

基于 FastAPI 的实时聊天应用后端服务。

## 功能特性

- ✅ 用户认证（注册/登录/信息更新）
- ✅ JWT Token 认证
- ✅ 查看用户个人资料
- ✅ 上传和更新个人头像
- ✅ 聊天室管理（创建/加入/列表）
- ✅ 实时消息发送和接收 (私聊/群聊)
- ✅ WebSocket 实时通信
- ✅ 发布和查看朋友圈动态
- ✅ AI 聊天集成（本地模型或 Ollama）
- ✅ 文件上传（图片）

## 技术栈

- Python 3.9+
- FastAPI
- SQLAlchemy
- MySQL 8.0+
- WebSocket
- Ollama (本地 AI 模型)

## 安装和运行

### 1. 安装依赖

```bash
pip install -r requirements.txt
```

### 2. 配置数据库

确保 MySQL 数据库已创建：

```sql
CREATE DATABASE chat_db_web CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

数据库配置在 `app/config.py` 中，默认配置：
- 数据库名: `chat_db_web`
- 用户名: `root`
- 密码: `pgy20041122`
- 主机: `localhost:3306`

### 3. 运行数据库迁移

数据库表会在首次启动时自动创建。

### 4. 启动服务

有两种方式启动服务：

**方式一：使用 run.py（推荐）**
```bash
cd chat-backend
python run.py
```

**方式二：使用 uvicorn 命令**
```bash
cd chat-backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

服务将在 `http://localhost:8000` 启动。

### 5. API 文档

启动后访问：
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## AI 模型配置

### 方式一：使用本地 Qwen3-0.6B 模型（推荐）

1. 确保模型文件在 `chat-backend/Qwen3-0.6B/` 目录下
2. 安装依赖：
   ```bash
   pip install transformers torch accelerate
   ```
3. 配置环境变量（可选）：
   ```bash
   export USE_LOCAL_MODEL=true
   export MODEL_PATH=Qwen3-0.6B
   export DEVICE=auto  # auto, cpu, cuda
   ```
4. 启动服务后，模型会在首次使用时自动加载

### 方式二：使用 Ollama（可选）

如果需要使用 Ollama：

1. 安装 Ollama: https://ollama.ai/
2. 拉取模型: `ollama pull llama2`
3. 启动服务: `ollama serve`
4. 设置环境变量：
   ```bash
   export USE_LOCAL_MODEL=false
   ```

默认配置在 `app/config.py` 中，优先使用本地模型。

## API 端点

### 用户与认证
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录
- `GET /api/auth/me` - 获取当前用户信息
- `PUT /api/auth/me` - 更新当前用户信息（例如：用户名、头像）

### 朋友圈 (Moments)
- `POST /api/moments` - 创建朋友圈动态
- `GET /api/moments` - 获取朋友圈动态列表

### 聊天室
- `GET /api/rooms` - 获取用户聊天室列表
- `POST /api/rooms` - 创建聊天室
- `POST /api/rooms/{room_id}/join` - 加入聊天室

### 消息
- `GET /api/messages/rooms/{room_id}` - 获取聊天记录
- `POST /api/messages` - 发送消息

### AI
- `POST /api/ai/chat` - AI 聊天

### 文件上传
- `POST /api/upload/image` - 上传图片
- `GET /api/upload/images/{filename}` - 获取图片

### WebSocket
- `WS /ws/{user_id}` - WebSocket 连接

## 环境变量

可以通过环境变量覆盖配置：

- `DATABASE_URL` - 数据库连接字符串
- `JWT_SECRET_KEY` - JWT 密钥
- `JWT_ALGORITHM` - JWT 算法（默认 HS256）
- `ACCESS_TOKEN_EXPIRE_MINUTES` - Token 过期时间（分钟）
- `OLLAMA_BASE_URL` - Ollama 服务地址
- `UPLOAD_DIR` - 文件上传目录
- `BACKEND_URL` - 后端服务地址

## 注意事项

1. 确保 MySQL 服务正在运行
2. 首次运行会自动创建数据库表
3. 文件上传目录会自动创建（默认：`uploads/`）
4. WebSocket 连接需要用户 ID，确保用户已登录

