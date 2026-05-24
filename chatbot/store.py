import sqlite3
import json
import os
from datetime import datetime


class ChatStore:
    def __init__(self, db_path: str = "./data/chat.db"):
        os.makedirs(os.path.dirname(db_path) or ".", exist_ok=True)
        self.conn = sqlite3.connect(db_path)
        self.conn.row_factory = sqlite3.Row
        self._init()

    def _init(self):
        self.conn.executescript("""
            CREATE TABLE IF NOT EXISTS conversations (
                id TEXT PRIMARY KEY, title TEXT, model TEXT,
                system_prompt TEXT, created_at TEXT, updated_at TEXT
            );
            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                conversation_id TEXT, role TEXT, content TEXT,
                model TEXT, tokens INTEGER, created_at TEXT,
                FOREIGN KEY (conversation_id) REFERENCES conversations(id)
            );
        """)
        self.conn.commit()

    def create_conversation(self, conv_id: str, title: str, model: str, system_prompt: str = ""):
        now = datetime.utcnow().isoformat()
        self.conn.execute(
            "INSERT INTO conversations VALUES (?,?,?,?,?,?)",
            (conv_id, title, model, system_prompt, now, now),
        )
        self.conn.commit()

    def add_message(self, conv_id: str, role: str, content: str, model: str = "", tokens: int = 0):
        self.conn.execute(
            "INSERT INTO messages (conversation_id,role,content,model,tokens,created_at) VALUES (?,?,?,?,?,?)",
            (conv_id, role, content, model, tokens, datetime.utcnow().isoformat()),
        )
        self.conn.execute("UPDATE conversations SET updated_at=? WHERE id=?", (datetime.utcnow().isoformat(), conv_id))
        self.conn.commit()

    def get_conversations(self, limit: int = 50) -> list[dict]:
        rows = self.conn.execute("SELECT * FROM conversations ORDER BY updated_at DESC LIMIT ?", (limit,)).fetchall()
        return [dict(r) for r in rows]

    def get_messages(self, conv_id: str) -> list[dict]:
        rows = self.conn.execute("SELECT * FROM messages WHERE conversation_id=? ORDER BY id", (conv_id,)).fetchall()
        return [dict(r) for r in rows]

    def delete_conversation(self, conv_id: str):
        self.conn.execute("DELETE FROM messages WHERE conversation_id=?", (conv_id,))
        self.conn.execute("DELETE FROM conversations WHERE id=?", (conv_id,))
        self.conn.commit()

    def get_stats(self) -> dict:
        convs = self.conn.execute("SELECT COUNT(*) FROM conversations").fetchone()[0]
        msgs = self.conn.execute("SELECT COUNT(*) FROM messages").fetchone()[0]
        tokens = self.conn.execute("SELECT COALESCE(SUM(tokens),0) FROM messages").fetchone()[0]
        return {"conversations": convs, "messages": msgs, "total_tokens": tokens}

    def close(self):
        self.conn.close()
