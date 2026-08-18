"use client";

import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { useRevisionStore } from "@/lib/store";
import { aiQuotaRemaining } from "@/lib/quota";
import { ChatTurn } from "@/lib/types";
import { inputClass } from "@/lib/ui";
import Button from "./Button";

export default function ChatPanel({ content }: { content: string }) {
  const aiUsageLog = useRevisionStore((s) => s.aiUsageLog);
  const recordAiUsage = useRevisionStore((s) => s.recordAiUsage);
  const remaining = aiQuotaRemaining(aiUsageLog);

  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending || remaining <= 0) return;

    const nextMessages: ChatTurn[] = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setInput("");
    setSending(true);
    setError("");
    recordAiUsage();

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, messages: nextMessages }),
      });
      if (!res.ok || !res.body) {
        const errText = await res.text();
        throw new Error(errText || "Erreur inconnue");
      }

      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        const snapshot = acc;
        setMessages((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = { role: "assistant", content: snapshot };
          return copy;
        });
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex h-[28rem] flex-col rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex-1 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <p className="text-sm text-slate-400 dark:text-slate-500">
            Pose une question sur cette fiche — l&apos;assistant répond en se basant sur son contenu.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
                  m.role === "user"
                    ? "ml-auto bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200"
                }`}
              >
                <p className="whitespace-pre-wrap">{m.content || "…"}</p>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
        )}
        {error && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
      </div>
      <form onSubmit={handleSend} className="flex gap-2 border-t border-slate-200 p-3 dark:border-slate-800">
        <input
          className={inputClass}
          placeholder={remaining > 0 ? "Pose ta question…" : "Limite quotidienne atteinte"}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={sending || remaining <= 0}
        />
        <Button type="submit" disabled={sending || remaining <= 0 || !input.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
