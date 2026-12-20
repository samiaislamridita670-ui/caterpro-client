"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type Msg = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "I'm planning a wedding for 150 guests — what do you recommend?",
  "What packages fit a budget of ৳800 per person?",
  "Suggest a corporate lunch package for 60 people",
  "Which packages are good for a birthday party?",
];

const INTRO: Msg = {
  role: "assistant",
  content:
    "Hello! I'm the CaterPro catering assistant. Tell me your event type, guest count, budget or food preferences and I'll recommend packages from our live menu with estimated costs. What are you planning?",
};

export default function AssistantPage() {
  const [messages, setMessages] = useState<Msg[]>([INTRO]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || loading) return;

    setError("");
    setInput("");
    const history = messages.filter((m) => m !== INTRO);
    const nextMessages: Msg[] = [...messages, { role: "user", content: message }];
    setMessages(nextMessages);
    setLoading(true);

    try {
      const response = await fetch(`${API}/api/assistant/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history: history.slice(-10) }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "The assistant is unavailable right now.");
      }

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.data?.reply || data.reply || "I couldn't produce a reply — please try again." },
      ]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "The assistant is unavailable right now.");
      // Remove the optimistic user bubble so a retry does not duplicate it
      setMessages((prev) => prev.slice(0, -1));
      setInput(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Navbar />
      <main>
        <section className="page-hero">
          <span className="eyebrow">Your Event Planning Companion</span>
          <h1>✧ Catering Assistant</h1>
          <p>Chat with our AI assistant for package recommendations and cost estimates from our live menu.</p>
        </section>

        <section className="section">
          <div className="form-card" style={{ maxWidth: 760, margin: "auto", padding: 0, overflow: "hidden" }}>
            {/* Chat header */}
            <div
              style={{
                background: "#12372a",
                color: "#eaf3ee",
                padding: "16px 22px",
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              <span aria-hidden>✦</span>
              <div>
                <strong style={{ display: "block" }}>CaterPro AI Assistant</strong>
                <small style={{ opacity: 0.75 }}>Recommends real packages · prices in BDT</small>
              </div>
            </div>

            {/* Messages */}
            <div
              style={{
                padding: "18px 22px",
                display: "flex",
                flexDirection: "column",
                gap: 12,
                maxHeight: 440,
                minHeight: 260,
                overflowY: "auto",
                background: "#f7faf8",
              }}
            >
              {messages.map((m, i) => (
                <div
                  key={i}
                  style={{
                    alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                    maxWidth: "85%",
                    padding: "10px 14px",
                    borderRadius: 14,
                    whiteSpace: "pre-wrap",
                    lineHeight: 1.65,
                    fontSize: 15,
                    background: m.role === "user" ? "#176b45" : "#ffffff",
                    color: m.role === "user" ? "#ffffff" : "#1d2b24",
                    boxShadow: "0 1px 3px rgba(18,55,42,0.08)",
                  }}
                >
                  {m.content}
                  {i === 0 && (
                    <div style={{ marginTop: 8 }}>
                      <Link href="/packages" style={{ fontWeight: 800, color: "#176b45" }}>
                        Explore Packages →
                      </Link>
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div
                  style={{
                    alignSelf: "flex-start",
                    padding: "10px 16px",
                    borderRadius: 14,
                    background: "#ffffff",
                    color: "#68766e",
                    boxShadow: "0 1px 3px rgba(18,55,42,0.08)",
                  }}
                  aria-live="polite"
                >
                  Thinking<span aria-hidden>…</span>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Suggestions */}
            {messages.length === 1 && !loading && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: "0 22px 14px", background: "#f7faf8" }}>
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    style={{
                      border: "1px solid #c9d8cf",
                      background: "#ffffff",
                      color: "#176b45",
                      borderRadius: 999,
                      padding: "7px 13px",
                      fontSize: 13,
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {error && (
              <div
                role="alert"
                style={{
                  margin: "0 22px 14px",
                  padding: "10px 14px",
                  borderRadius: 10,
                  background: "#fff0ed",
                  color: "#a52b20",
                  fontSize: 14,
                }}
              >
                {error}
              </div>
            )}

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              style={{
                display: "flex",
                gap: 10,
                padding: "16px 22px",
                borderTop: "1px solid #e3ece6",
                background: "#ffffff",
                flexWrap: "wrap",
              }}
            >
              <input
                className="field"
                style={{ flex: "1 1 240px", marginBottom: 0 }}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about events, guests, budget or menus..."
                maxLength={2000}
                disabled={loading}
                aria-label="Message the catering assistant"
              />
              <button className="btn btn-primary" type="submit" disabled={loading || !input.trim()}>
                {loading ? "Sending..." : "Send"}
              </button>
            </form>
          </div>

          <p style={{ textAlign: "center", marginTop: 18, color: "#68766e", fontSize: 14 }}>
            Recommendations use our live package database. For bookings, head to your{" "}
            <Link href="/customer" style={{ fontWeight: 800 }}>dashboard</Link>.
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
