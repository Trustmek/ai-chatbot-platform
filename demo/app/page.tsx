"use client";
import { useState, useEffect, useRef, useCallback } from "react";

const MODELS = [
  { id: "mimo", name: "MiMo V2.5 Pro", icon: "🧠", color: "#a855f7", strength: "Reasoning & Analysis" },
  { id: "claude", name: "Claude Sonnet", icon: "⚡", color: "#f97316", strength: "Code & Technical" },
  { id: "deepseek", name: "DeepSeek V3", icon: "🌊", color: "#3b82f6", strength: "General Knowledge" },
  { id: "auto", name: "Auto Router", icon: "🎯", color: "#22c55e", strength: "Best model per query" },
];

const DEMO_RESPONSES: Record<string, string[]> = {
  mimo: [
    "Let me think through this step by step...\n\nThe key insight here is that we need to consider the problem from multiple angles. First, let's analyze the constraints, then evaluate the trade-offs between different approaches.\n\nBased on my reasoning, the optimal solution involves a balanced approach that prioritizes correctness while maintaining efficiency.",
    "Great question! Let me break this down systematically.\n\n1. **Core Analysis**: The fundamental issue relates to how we structure the data flow\n2. **Key Consideration**: We need to account for edge cases that aren't immediately obvious\n3. **Recommendation**: A hybrid approach combining top-down design with bottom-up optimization\n\nThis reasoning is based on analyzing similar patterns across multiple domains.",
  ],
  claude: [
    "Here's a clean implementation:\n\n```python\ndef solve(data: list[int]) -> int:\n    \"\"\"Process data using divide-and-conquer.\"\"\"\n    if len(data) <= 1:\n        return sum(data)\n    mid = len(data) // 2\n    left = solve(data[:mid])\n    right = solve(data[mid:])\n    return left + right\n```\n\nThis runs in O(n log n) time with O(log n) stack space. The base case handles empty and single-element lists.",
    "I'd approach this with a clean architecture:\n\n```typescript\ninterface Config {\n  retries: number;\n  timeout: number;\n  fallback: () => void;\n}\n\nasync function fetchWithRetry(url: string, config: Config): Promise<Response> {\n  for (let i = 0; i < config.retries; i++) {\n    try {\n      const res = await fetch(url, { signal: AbortSignal.timeout(config.timeout) });\n      if (res.ok) return res;\n    } catch (e) {\n      if (i === config.retries - 1) config.fallback();\n    }\n  }\n  throw new Error('All retries exhausted');\n}\n```\n\nKey points: proper typing, timeout handling, and graceful degradation.",
  ],
  deepseek: [
    "That's an interesting topic! Here's what I know:\n\nThe concept you're asking about has evolved significantly over the past few years. Originally developed in research settings, it has now become mainstream with applications across industries.\n\n**Key highlights:**\n- Scalability improved by 10x with modern approaches\n- Cost reduction of ~60% through optimization\n- Growing community with 50K+ active contributors\n\nWant me to dive deeper into any specific aspect?",
    "Happy to help with that! Here's a comprehensive overview:\n\nThe landscape has changed dramatically. What was once niche technology is now standard practice in most organizations.\n\n**Current trends:**\n- Integration with AI/ML pipelines\n- Focus on developer experience\n- Cloud-native architectures dominating\n- Open source alternatives gaining traction\n\nThe consensus among experts is that this will continue evolving rapidly over the next 2-3 years.",
  ],
};

function ri(min: number, max: number) { return Math.floor(Math.random() * (max - min + 1)) + min; }

interface Message { id: string; role: "user" | "assistant"; content: string; model?: string; time: string; }
interface Conv { id: string; title: string; model: string; messages: Message[]; lastMsg: string; time: string; }

const WELCOME_MSGS = [
  { q: "Explain quantum computing", icon: "🔬" },
  { q: "Write a Python web scraper", icon: "🐍" },
  { q: "Best practices for REST APIs", icon: "🔗" },
  { q: "Compare React vs Vue", icon: "⚛️" },
];

export default function ChatPage() {
  const [convs, setConvs] = useState<Conv[]>([]);
  const [active, setActive] = useState<Conv | null>(null);
  const [input, setInput] = useState("");
  const [selectedModel, setSelectedModel] = useState("auto");
  const [isTyping, setIsTyping] = useState(false);
  const [typingModel, setTypingModel] = useState("");
  const [showModelPicker, setShowModelPicker] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const messagesEnd = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const now = () => new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

  const scrollToBottom = useCallback(() => {
    messagesEnd.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => { scrollToBottom(); }, [active?.messages, isTyping, scrollToBottom]);

  const getResponse = (model: string): string => {
    const provider = model === "auto" ? ["mimo", "claude", "deepseek"][ri(0, 2)] : model;
    const responses = DEMO_RESPONSES[provider] || DEMO_RESPONSES.deepseek;
    return responses[ri(0, responses.length - 1)];
  };

  const simulateStream = async (conv: Conv, userMsg: Message, model: string) => {
    const provider = model === "auto" ? ["mimo", "claude", "deepseek"][ri(0, 2)] : model;
    const modelName = MODELS.find((m) => m.id === provider)?.name || provider;
    setIsTyping(true);
    setTypingModel(modelName);

    const fullText = getResponse(model);
    const assistantMsg: Message = { id: Math.random().toString(36).slice(2, 8), role: "assistant", content: "", model: modelName, time: now() };

    // Add empty assistant message
    const updateConv = (msgs: Message[]) => {
      const updated = { ...conv, messages: msgs, lastMsg: fullText.slice(0, 30), time: now() };
      setActive(updated);
      setConvs((prev) => prev.map((c) => (c.id === conv.id ? updated : c)));
    };

    const msgs = [...conv.messages, userMsg, assistantMsg];
    updateConv(msgs);

    // Stream tokens
    for (let i = 0; i < fullText.length; i += ri(1, 4)) {
      await new Promise((r) => setTimeout(r, 15 + Math.random() * 25));
      assistantMsg.content = fullText.slice(0, i + 1);
      updateConv([...conv.messages, userMsg, { ...assistantMsg }]);
    }
    assistantMsg.content = fullText;
    updateConv([...conv.messages, userMsg, { ...assistantMsg }]);
    setIsTyping(false);
  };

  const send = () => {
    if (!input.trim()) return;
    const text = input.trim();
    setInput("");

    const userMsg: Message = { id: Math.random().toString(36).slice(2, 8), role: "user", content: text, time: now() };

    if (!active) {
      const newConv: Conv = {
        id: Math.random().toString(36).slice(2, 8),
        title: text.slice(0, 40) + (text.length > 40 ? "..." : ""),
        model: selectedModel,
        messages: [userMsg],
        lastMsg: text.slice(0, 30),
        time: now(),
      };
      setConvs((p) => [newConv, ...p]);
      setActive(newConv);
      simulateStream(newConv, userMsg, selectedModel);
    } else {
      const updated = { ...active, messages: [...active.messages, userMsg], lastMsg: text.slice(0, 30), time: now() };
      setActive(updated);
      setConvs((p) => p.map((c) => (c.id === active.id ? updated : c)));
      simulateStream(updated, userMsg, selectedModel);
    }
  };

  const newChat = () => { setActive(null); setInput(""); };

  const modelInfo = MODELS.find((m) => m.id === selectedModel)!;

  return (
    <div style={{ display: "flex", height: "100vh", background: "#0f0f0f" }}>
      {/* Sidebar */}
      <div style={{ width: sidebarOpen ? 280 : 0, background: "#141414", borderRight: "1px solid #1f1f1f", display: "flex", flexDirection: "column", transition: "width 0.2s", overflow: "hidden", flexShrink: 0 }}>
        <div style={{ padding: "16px 16px 12px", borderBottom: "1px solid #1f1f1f" }}>
          <button onClick={newChat} style={{ width: "100%", padding: "10px 16px", background: "#22c55e", color: "#000", border: "none", borderRadius: 8, cursor: "pointer", fontSize: 14, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <span style={{ fontSize: 18 }}>+</span> New Chat
          </button>
        </div>
        <div style={{ flex: 1, overflow: "auto", padding: "8px" }}>
          {convs.length === 0 ? (
            <div style={{ color: "#404040", fontSize: 13, textAlign: "center", padding: "40px 16px" }}>No conversations yet.<br/>Start chatting!</div>
          ) : convs.map((c) => (
            <div key={c.id} onClick={() => setActive(c)} style={{ padding: "10px 12px", borderRadius: 8, cursor: "pointer", marginBottom: 4, background: active?.id === c.id ? "#1f1f1f" : "transparent", border: active?.id === c.id ? "1px solid #333" : "1px solid transparent", transition: "all 0.15s" }}
              onMouseEnter={(e) => { if (active?.id !== c.id) e.currentTarget.style.background = "#1a1a1a"; }}
              onMouseLeave={(e) => { if (active?.id !== c.id) e.currentTarget.style.background = "transparent"; }}>
              <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.title}</div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 11, color: "#525252" }}>{c.messages.length} msgs</span>
                <span style={{ fontSize: 11, color: "#404040" }}>{c.time}</span>
              </div>
            </div>
          ))}
        </div>
        <div style={{ padding: "12px 16px", borderTop: "1px solid #1f1f1f", fontSize: 11, color: "#404040", textAlign: "center" }}>
          AI Chatbot Platform v1.0
        </div>
      </div>

      {/* Main Area */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        {/* Top Bar */}
        <div style={{ height: 56, borderBottom: "1px solid #1f1f1f", display: "flex", alignItems: "center", padding: "0 16px", gap: 12, flexShrink: 0 }}>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} style={{ background: "none", border: "none", color: "#737373", cursor: "pointer", fontSize: 20, padding: 4 }}>☰</button>
          {active && <div style={{ fontSize: 15, fontWeight: 600, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{active.title}</div>}
          {!active && <div style={{ fontSize: 15, fontWeight: 600, flex: 1 }}>AI Chatbot Platform</div>}
          {/* Model Selector */}
          <div style={{ position: "relative" }}>
            <button onClick={() => setShowModelPicker(!showModelPicker)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 14px", background: "#1a1a1a", border: "1px solid #333", borderRadius: 20, cursor: "pointer", color: "#e0e0e0", fontSize: 13 }}>
              <span>{modelInfo.icon}</span>
              <span>{modelInfo.name}</span>
              <span style={{ fontSize: 10, color: "#525252" }}>▼</span>
            </button>
            {showModelPicker && (
              <div style={{ position: "absolute", top: "100%", right: 0, marginTop: 8, background: "#1a1a1a", border: "1px solid #333", borderRadius: 12, padding: 8, minWidth: 240, zIndex: 100, boxShadow: "0 8px 32px rgba(0,0,0,0.5)" }}>
                {MODELS.map((m) => (
                  <div key={m.id} onClick={() => { setSelectedModel(m.id); setShowModelPicker(false); }}
                    style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", borderRadius: 8, cursor: "pointer", background: selectedModel === m.id ? "#222" : "transparent", border: selectedModel === m.id ? `1px solid ${m.color}30` : "1px solid transparent" }}
                    onMouseEnter={(e) => { if (selectedModel !== m.id) e.currentTarget.style.background = "#222"; }}
                    onMouseLeave={(e) => { if (selectedModel !== m.id) e.currentTarget.style.background = selectedModel === m.id ? "#222" : "transparent"; }}>
                    <span style={{ fontSize: 22 }}>{m.icon}</span>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{m.name}</div>
                      <div style={{ fontSize: 11, color: "#525252" }}>{m.strength}</div>
                    </div>
                    {selectedModel === m.id && <span style={{ marginLeft: "auto", color: m.color }}>✓</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Messages Area */}
        <div style={{ flex: 1, overflow: "auto", padding: "0 0 16px" }}>
          {!active ? (
            /* Welcome Screen */
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", padding: 32 }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>💬</div>
              <h1 style={{ fontSize: 28, fontWeight: 700, margin: "0 0 8px", letterSpacing: -1 }}>How can I help you today?</h1>
              <p style={{ color: "#525252", margin: "0 0 32px", fontSize: 15 }}>Choose a model and start chatting</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12, maxWidth: 500, width: "100%" }}>
                {WELCOME_MSGS.map((w) => (
                  <button key={w.q} onClick={() => { setInput(w.q); }}
                    style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 16px", background: "#171717", border: "1px solid #262626", borderRadius: 12, cursor: "pointer", color: "#a3a3a3", fontSize: 13, textAlign: "left", transition: "all 0.15s" }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#404040"; e.currentTarget.style.background = "#1a1a1a"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#262626"; e.currentTarget.style.background = "#171717"; }}>
                    <span style={{ fontSize: 20 }}>{w.icon}</span>
                    <span>{w.q}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Chat Messages */
            <div style={{ maxWidth: 800, margin: "0 auto", padding: "24px 16px" }}>
              {active.messages.map((msg) => (
                <div key={msg.id} style={{ marginBottom: 24, display: "flex", flexDirection: msg.role === "user" ? "row-reverse" : "row", gap: 12 }}>
                  {/* Avatar */}
                  <div style={{ width: 32, height: 32, borderRadius: "50%", background: msg.role === "user" ? "#3b82f6" : "#22c55e", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, flexShrink: 0 }}>
                    {msg.role === "user" ? "👤" : "🤖"}
                  </div>
                  {/* Bubble */}
                  <div style={{ maxWidth: "80%", minWidth: 100 }}>
                    {msg.role === "assistant" && msg.model && (
                      <div style={{ fontSize: 11, color: "#525252", marginBottom: 4, paddingLeft: 4 }}>{msg.model}</div>
                    )}
                    <div style={{
                      padding: "12px 16px",
                      borderRadius: msg.role === "user" ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                      background: msg.role === "user" ? "#1d4ed8" : "#1a1a1a",
                      border: msg.role === "user" ? "none" : "1px solid #262626",
                      fontSize: 14,
                      lineHeight: 1.65,
                      whiteSpace: "pre-wrap",
                      wordBreak: "break-word",
                    }}>
                      {msg.content.split(/(```[\s\S]*?```|`[^`]+`|\*\*[^*]+\*\*)/).map((part, i) => {
                        if (part.startsWith("```") && part.endsWith("```")) {
                          const code = part.slice(3, -3).replace(/^\w+\n/, "");
                          return <pre key={i} style={{ background: "#0a0a0a", borderRadius: 8, padding: 12, margin: "8px 0", fontSize: 12, fontFamily: "'JetBrains Mono', monospace", overflow: "auto", border: "1px solid #1f1f1f" }}>{code}</pre>;
                        }
                        if (part.startsWith("`") && part.endsWith("`")) {
                          return <code key={i} style={{ background: "#262626", padding: "1px 6px", borderRadius: 4, fontSize: 13, fontFamily: "'JetBrains Mono', monospace" }}>{part.slice(1, -1)}</code>;
                        }
                        if (part.startsWith("**") && part.endsWith("**")) {
                          return <strong key={i} style={{ color: "#f5f5f5" }}>{part.slice(2, -2)}</strong>;
                        }
                        return <span key={i}>{part}</span>;
                      })}
                    </div>
                    <div style={{ fontSize: 11, color: "#404040", marginTop: 4, paddingLeft: 4, textAlign: msg.role === "user" ? "right" : "left" }}>{msg.time}</div>
                  </div>
                </div>
              ))}
              {/* Typing Indicator */}
              {isTyping && (
                <div style={{ display: "flex", gap: 12, marginBottom: 24 }}>
                  <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#22c55e", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>🤖</div>
                  <div style={{ padding: "12px 16px", borderRadius: "16px 16px 16px 4px", background: "#1a1a1a", border: "1px solid #262626", display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 12, color: "#525252" }}>{typingModel}</span>
                    <div style={{ display: "flex", gap: 4 }}>
                      {[0, 1, 2].map((i) => (
                        <div key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: "#525252", animation: `pulse 1.4s ${i * 0.2}s infinite` }} />
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEnd} />
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div style={{ padding: "12px 16px 16px", borderTop: "1px solid #1f1f1f", background: "#0f0f0f" }}>
          <div style={{ maxWidth: 800, margin: "0 auto", display: "flex", gap: 10, alignItems: "flex-end" }}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder="Type a message..."
              rows={1}
              style={{ flex: 1, padding: "12px 16px", background: "#171717", border: "1px solid #262626", borderRadius: 12, color: "#e0e0e0", fontSize: 14, fontFamily: "inherit", resize: "none", outline: "none", lineHeight: 1.5, maxHeight: 150, transition: "border-color 0.15s" }}
              onFocus={(e) => { e.currentTarget.style.borderColor = "#3b82f6"; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = "#262626"; }}
            />
            <button onClick={send} disabled={!input.trim() || isTyping}
              style={{ width: 44, height: 44, borderRadius: 12, background: input.trim() && !isTyping ? "#3b82f6" : "#1f1f1f", border: "none", cursor: input.trim() && !isTyping ? "pointer" : "default", color: input.trim() && !isTyping ? "#fff" : "#404040", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.15s", flexShrink: 0 }}>
              ↑
            </button>
          </div>
          <div style={{ maxWidth: 800, margin: "6px auto 0", textAlign: "center", fontSize: 11, color: "#333" }}>
            AI Chatbot Platform — Multi-Model Streaming Chat
          </div>
        </div>
      </div>

      <style>{`
        @keyframes pulse { 0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); } 40% { opacity: 1; transform: scale(1); } }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #333; border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: #444; }
      `}</style>
    </div>
  );
}
