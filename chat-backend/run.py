#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
后端服务启动脚本
直接运行此文件即可启动后端服务
"""
import uvicorn

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,  # 开发模式，代码变更自动重载
        log_level="info"
    )

