export default function ChatbotMessage({ from, text }) {
  return <div className={"msg " + from}>{text}</div>;
}
