# AI Chatbot Platform

A multi-model AI chatbot platform with real-time streaming, conversation management, and a modern chat UI — powered by Xiaomi MiMo, Claude, and DeepSeek.

## Features

- **Multi-Model Support** — Switch between MiMo V2.5 Pro, Claude Sonnet, and DeepSeek V3 mid-conversation
- **Real-Time Streaming** — Token-by-token streaming with typing indicators
- **Conversation History** — Persistent chat sessions with sidebar navigation
- **Smart Routing** — Auto-select best model based on query type (code → Claude, reasoning → MiMo, general → DeepSeek)
- **System Prompts** — Customizable persona per conversation
- **Dark Theme** — Modern glassmorphism UI with smooth animations

## Architecture

```
┌─────────────────────────────────────┐
│        Chat UI (Next.js 14)         │
│  Sidebar │ Messages │ Input Bar     │
├─────────────────────────────────────┤
│      API Layer (FastAPI)            │
│  /chat/stream  /conversations       │
├──────────┬──────────┬───────────────┤
│  MiMo    │  Claude  │   DeepSeek    │
│  V2.5    │  Sonnet  │   V3          │
└──────────┴──────────┴───────────────┘
```

## Quick Start

```bash
pip install -r requirements.txt
python -m chatbot          # Start API server on :8000
cd demo && npm run dev     # Start UI on :3000
```

## Configuration

```env
MIMO_API_KEY=your_key
CLAUDE_API_KEY=your_key
DEEPSEEK_API_KEY=your_key
DEFAULT_MODEL=mimo-v2.5-pro
```

## Tech Stack

- **Backend**: Python 3.11, FastAPI, asyncio, httpx
- **Frontend**: Next.js 14, React 18, CSS-in-JS
- **Storage**: SQLite for conversation persistence
- **Models**: MiMo V2.5, Claude Sonnet, DeepSeek V3

## License

MIT
