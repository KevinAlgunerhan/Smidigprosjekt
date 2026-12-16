import { useState, useEffect } from "react";
import ChatbotMessage from "./ChatbotMessage.jsx";

export default function ChatbotWindow({ onClose }) {
  const [messages, setMessages] = useState(() => {
    const saved = localStorage.getItem("chat");
    if (saved) return JSON.parse(saved);
    return [{ from: "bot", text: "Hei! Spør meg om boligprosjektene våre." }];
  });
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    localStorage.setItem("chat", JSON.stringify(messages));
  }, [messages]);

  async function send(e) {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const newList = [...messages, { from: "user", text: input }];
    setMessages(newList);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("http://localhost:3000/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: input }),
      });
      const data = await res.json();
      setMessages([
        ...newList,
        { from: "bot", text: data.answer || data.error },
      ]);
    } catch {
      setMessages([
        ...newList,
        {
          from: "bot",
          text: "Fikk ikke kontakt med serveren. Kjører backend?",
        },
      ]);
    }

    setLoading(false);
  }

  return (
    <div className="chat-window">
      <div className="chat-top">
        <span>Chat med oss</span>
        <button onClick={onClose}>×</button>
      </div>

      <div className="chat-messages">
        {messages.map((m, i) => (
          <ChatbotMessage key={i} from={m.from} text={m.text} />
        ))}
        {loading && <ChatbotMessage from="bot" text="skriver..." />}
      </div>

      <form className="chat-form" onSubmit={send}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Skriv en melding..."
        />
        <button type="submit">Send</button>
      </form>
    </div>
  );
}
