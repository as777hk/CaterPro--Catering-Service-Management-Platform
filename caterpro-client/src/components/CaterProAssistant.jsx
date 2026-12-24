"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Sparkles, X, Send, Loader2, Bot } from "lucide-react";
import { apiFetch } from "@/lib/api";

const QUICK_PROMPTS = [
  "Birthday party for 80 guests with 40,000 BDT budget",
  "Best wedding catering package for 200 guests?",
  "How does CaterPro's payment workflow work?",
];

export default function CaterProAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! I'm CaterPro Assistant. Tell me your event type, guest count, and budget — I'll recommend real catering packages from our live catalog.",
    },
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    const nextMessages = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await apiFetch("/api/ai/chat", {
        method: "POST",
        body: { message: text, history: nextMessages.slice(-6) },
      });
      setMessages((prev) => [...prev, { role: "assistant", content: res.reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: err.message || "Sorry, I couldn't reach CaterPro Assistant right now. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const renderMessageContent = (content) => {
    // Turn /packages/<id> mentions into clickable buttons
    const parts = content.split(/(\/packages\/[a-f0-9]{24})/gi);
    return parts.map((part, idx) =>
      /^\/packages\/[a-f0-9]{24}$/i.test(part) ? (
        <Link
          key={idx}
          href={part}
          onClick={() => setOpen(false)}
          className="mx-1 inline-flex items-center rounded-md bg-brand-100 px-2 py-0.5 text-xs font-bold text-brand-700 underline hover:bg-brand-200"
        >
          View Package
        </Link>
      ) : (
        <span key={idx}>{part}</span>
      )
    );
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="flex h-[520px] w-[350px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-espresso-200 bg-white shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between bg-espresso-900 px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-600">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-bold leading-none">CaterPro Assistant</h3>
                <p className="mt-0.5 text-[11px] text-espresso-300">Live package & budget advisor</p>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="rounded-lg p-1 text-espresso-300 hover:bg-espresso-800">
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#FAF7F2] p-4">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                    m.role === "user"
                      ? "rounded-br-sm bg-brand-600 text-white"
                      : "rounded-bl-sm border border-espresso-200 bg-white text-espresso-800"
                  }`}
                >
                  {renderMessageContent(m.content)}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl border border-espresso-200 bg-white px-3.5 py-2.5 text-xs text-espresso-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-600" />
                  Checking live packages...
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick prompts */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-espresso-100 bg-white px-3 py-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                onClick={() => sendMessage(q)}
                className="shrink-0 rounded-full border border-espresso-200 bg-espresso-50 px-2.5 py-1 text-[11px] font-medium text-espresso-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t border-espresso-200 bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about packages, guests, budget..."
              className="flex-1 rounded-xl border border-espresso-200 px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white transition hover:bg-brand-700 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="group flex items-center gap-2.5 rounded-full bg-espresso-900 py-3 pl-4 pr-5 text-sm font-semibold text-white shadow-xl transition hover:scale-105 hover:bg-brand-600"
        >
          <Bot className="h-5 w-5 text-brand-400 group-hover:text-white" />
          <span>CaterPro AI</span>
        </button>
      )}
    </div>
  );
}
