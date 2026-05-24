import os
import httpx
from typing import AsyncGenerator


MODELS = {
    "mimo": {
        "name": "MiMo V2.5 Pro",
        "base": "https://api.xiaomimimo.com/v1",
        "key": "MIMO_API_KEY",
        "model": "mimo-v2.5-pro",
        "strength": "reasoning",
    },
    "claude": {
        "name": "Claude Sonnet",
        "base": "https://api.anthropic.com/v1",
        "key": "CLAUDE_API_KEY",
        "model": "claude-sonnet-4-20250514",
        "strength": "code",
    },
    "deepseek": {
        "name": "DeepSeek V3",
        "base": "https://api.deepseek.com/v1",
        "key": "DEEPSEEK_API_KEY",
        "model": "deepseek-chat",
        "strength": "general",
    },
}


class LLMRouter:
    def __init__(self):
        self.client = httpx.AsyncClient(timeout=120.0)

    def get_model_info(self, provider: str) -> dict:
        return MODELS.get(provider, MODELS["mimo"])

    def auto_route(self, message: str) -> str:
        code_keywords = ["code", "function", "bug", "error", "implement", "refactor", "debug", "class", "api", "endpoint"]
        reasoning_keywords = ["explain", "why", "analyze", "compare", "evaluate", "reason", "think", "calculate"]
        msg = message.lower()
        if any(k in msg for k in code_keywords):
            return "claude"
        if any(k in msg for k in reasoning_keywords):
            return "mimo"
        return "deepseek"

    async def stream(self, provider: str, messages: list[dict], system: str = "") -> AsyncGenerator[str, None]:
        cfg = self.get_model_info(provider)
        api_key = os.getenv(cfg["key"], "demo-key")
        payload = {
            "model": cfg["model"],
            "messages": ([{"role": "system", "content": system}] if system else []) + messages,
            "temperature": 0.7,
            "max_tokens": 4096,
            "stream": True,
        }
        headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
        try:
            async with self.client.stream("POST", f"{cfg['base']}/chat/completions", json=payload, headers=headers) as resp:
                async for line in resp.aiter_lines():
                    if line.startswith("data: ") and line != "data: [DONE]":
                        import json
                        try:
                            chunk = json.loads(line[6:])
                            delta = chunk.get("choices", [{}])[0].get("delta", {})
                            if "content" in delta:
                                yield delta["content"]
                        except json.JSONDecodeError:
                            continue
        except Exception:
            yield f"[Error: Could not connect to {cfg['name']}]"

    async def complete(self, provider: str, messages: list[dict], system: str = "") -> tuple[str, int]:
        cfg = self.get_model_info(provider)
        api_key = os.getenv(cfg["key"], "demo-key")
        payload = {
            "model": cfg["model"],
            "messages": ([{"role": "system", "content": system}] if system else []) + messages,
            "temperature": 0.7,
            "max_tokens": 4096,
        }
        headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
        resp = await self.client.post(f"{cfg['base']}/chat/completions", json=payload, headers=headers)
        resp.raise_for_status()
        data = resp.json()
        return data["choices"][0]["message"]["content"], data.get("usage", {}).get("total_tokens", 0)

    async def close(self):
        await self.client.aclose()
