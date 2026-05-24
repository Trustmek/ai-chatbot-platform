import uuid
import json
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from .router import LLMRouter, MODELS
from .store import ChatStore


class ChatRequest(BaseModel):
    message: str
    model: str = "auto"
    conversation_id: str = ""
    system_prompt: str = "You are a helpful AI assistant."


def create_app() -> FastAPI:
    app = FastAPI(title="AI Chatbot Platform", version="1.0.0")
    app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
    router = LLMRouter()
    store = ChatStore()

    @app.get("/api/models")
    def list_models():
        return {k: {"name": v["name"], "strength": v["strength"]} for k, v in MODELS.items()}

    @app.get("/api/conversations")
    def list_conversations():
        return store.get_conversations()

    @app.get("/api/conversations/{conv_id}/messages")
    def get_messages(conv_id: str):
        return store.get_messages(conv_id)

    @app.delete("/api/conversations/{conv_id}")
    def delete_conversation(conv_id: str):
        store.delete_conversation(conv_id)
        return {"status": "deleted"}

    @app.post("/api/chat")
    async def chat(req: ChatRequest):
        conv_id = req.conversation_id or str(uuid.uuid4())[:8]
        provider = req.model if req.model != "auto" else router.auto_route(req.message)
        if not req.conversation_id:
            title = req.message[:50] + ("..." if len(req.message) > 50 else "")
            store.create_conversation(conv_id, title, provider, req.system_prompt)
        store.add_message(conv_id, "user", req.message)
        messages = [{"role": m["role"], "content": m["content"]} for m in store.get_messages(conv_id)]
        response, tokens = await router.complete(provider, messages, req.system_prompt)
        store.add_message(conv_id, "assistant", response, provider, tokens)
        return {"id": conv_id, "response": response, "model": provider, "tokens": tokens}

    @app.post("/api/chat/stream")
    async def chat_stream(req: ChatRequest):
        conv_id = req.conversation_id or str(uuid.uuid4())[:8]
        provider = req.model if req.model != "auto" else router.auto_route(req.message)
        if not req.conversation_id:
            title = req.message[:50] + ("..." if len(req.message) > 50 else "")
            store.create_conversation(conv_id, title, provider, req.system_prompt)
        store.add_message(conv_id, "user", req.message)
        messages = [{"role": m["role"], "content": m["content"]} for m in store.get_messages(conv_id)]

        async def generate():
            full = ""
            async for chunk in router.stream(provider, messages, req.system_prompt):
                full += chunk
                yield f"data: {json.dumps({'content': chunk, 'model': provider, 'conv_id': conv_id})}\n\n"
            store.add_message(conv_id, "assistant", full, provider)
            yield "data: [DONE]\n\n"

        return StreamingResponse(generate(), media_type="text/event-stream")

    @app.get("/api/stats")
    def stats():
        return store.get_stats()

    return app
