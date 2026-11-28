export default function Message({ message, isMine }) {
  const time = new Date(message.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return <div className={`message-row ${isMine ? 'mine' : 'theirs'}`}>
    <div className={`message-bubble ${isMine ? 'sent-message' : 'received-message'}`}>
      <div className="message-text">{message.message}</div>
      <span className="message-time">{time}</span>
    </div>
  </div>;
}
