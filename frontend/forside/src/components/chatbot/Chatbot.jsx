import { useState } from "react";
import ChatbotWindow from "./ChatbotWindow.jsx";
import "./Chatbot.css";
export default function Chatbot() {
  const [open, setOpen] = useState(false);
  return (
    <div className="chatbot">
      {open && <ChatbotWindow onClose={() => setOpen(false)} />}
      {!open && (
        <button className="chat-btn" onClick={() => setOpen(true)}>
          Chat med oss
        </button>
      )}
    </div>
  );
}
