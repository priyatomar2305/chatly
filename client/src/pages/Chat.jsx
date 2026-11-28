import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, LogOut, MessageCircle, Send, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { createSocket } from "../services/socket";
import { useAuth } from "../context/AuthContext";
import UserList from "../components/UserList";
import Message from "../components/Message";

export default function Chat() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatMap, setChatMap] = useState(new Map());
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const socketRef = useRef(null);
  const messageEndRef = useRef(null);
  const selectedRef = useRef(null);
  const usersRef = useRef([]);
  selectedRef.current = selectedUser;
  usersRef.current = users;

  const addMessageToList = useCallback(
    (message) => {
      setChatMap((previous) => {
        const next = new Map(previous);
        const otherId =
          message.sender === user._id ? message.receiver : message.sender;
        const existing = next.get(otherId);
        if (
          !existing ||
          new Date(message.createdAt) >=
            new Date(existing.lastMessage.createdAt)
        ) {
          const otherUser =
            usersRef.current.find((item) => item._id === otherId) ||
            existing?.user ||
            (selectedRef.current?._id === otherId ? selectedRef.current : null);
          if (otherUser)
            next.set(otherId, { user: otherUser, lastMessage: message });
        }
        return new Map(
          [...next.entries()].sort(
            (a, b) =>
              new Date(b[1].lastMessage.createdAt) -
              new Date(a[1].lastMessage.createdAt),
          ),
        );
      });
    },
    [user._id],
  );

  useEffect(() => {
    let active = true;
    async function loadInitialData() {
      try {
        const [usersResponse, chatsResponse] = await Promise.all([
          api.get("/users"),
          api.get("/messages/chats"),
        ]);
        if (!active) return;
        setUsers(usersResponse.data.users);
        const map = new Map(
          chatsResponse.data.chats.map((chat) => [chat.user._id, chat]),
        );
        setChatMap(map);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load chat data.");
      }
    }
    loadInitialData();
    const socket = createSocket();
    socketRef.current = socket;
    socket.connect();
    socket.on("newUser", (newUser) => {
      if (newUser._id === user._id) return;
      setUsers((previous) =>
        previous.some((item) => item._id === newUser._id)
          ? previous
          : [...previous, newUser].sort((a, b) =>
              a.username.localeCompare(b.username),
            ),
      );
    });
    socket.on("receiveMessage", (message) => {
      addMessageToList(message);
      const current = selectedRef.current;
      if (
        current &&
        (message.sender === current._id || message.receiver === current._id)
      ) {
        setMessages((previous) =>
          previous.some((item) => item._id === message._id)
            ? previous
            : [...previous, message],
        );
      }
    });
    socket.on("connect_error", () =>
      setError(
        "Real-time connection failed. Please refresh and sign in again.",
      ),
    );
    return () => {
      active = false;
      socket.off();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user._id, addMessageToList]);

  // useEffect(() => {
  //   messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
  // }, [messages]);
useEffect(() => {
  const box = document.querySelector(".messages-area");
  if (box) box.scrollTop = box.scrollHeight;
}, [messages]);
  async function selectUser(otherUser) {
    setSelectedUser(otherUser);
    setMobileChatOpen(true);
    setMessages([]);
    setError("");
    const socket = socketRef.current;
    if (socket?.connected)
      socket.emit("joinRoom", otherUser._id, (result) => {
        if (!result?.ok) setError(result?.message || "Could not join chat.");
      });
    try {
      const response = await api.get(`/messages/${otherUser._id}`);
      setMessages(response.data.messages);
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not load message history.",
      );
    }
  }

  function sendMessage(event) {
    event.preventDefault();
    const message = draft.trim();
    if (!message || !selectedUser || !socketRef.current?.connected) return;
    setError("");
    socketRef.current.emit(
      "sendMessage",
      { receiverId: selectedUser._id, message },
      (result) => {
        if (result?.ok) {
          setDraft("");
          addMessageToList(result.message);
          setMessages((previous) =>
            previous.some((item) => item._id === result.message._id)
              ? previous
              : [...previous, result.message],
          );
        } else setError(result?.message || "Message could not be sent.");
      },
    );
  }

  async function logout() {
    try {
      await api.post("/auth/logout");
    } catch (err) {
      /* Clear local session even if server is unreachable. */
    }
    socketRef.current?.disconnect();
    setUser(null);
    navigate("/login", { replace: true });
  }

  const chatMapForList = useMemo(() => chatMap, [chatMap]);
  return (
    <main className="chat-app">
      <UserList
        users={users}
        selectedUser={selectedUser}
        onSelect={selectUser}
        search={search}
        setSearch={setSearch}
        currentUser={user}
        chatMap={chatMapForList}
        onLogout={logout}
      />
      <section
        className={`conversation ${mobileChatOpen ? "mobile-open" : ""}`}
      >
        {selectedUser ? (
          <>
            <header className="conversation-header">
              <button
                className="back-button"
                onClick={() => setMobileChatOpen(false)}
                aria-label="Back to chats"
              >
                <ArrowLeft size={20} />
              </button>
              <div className="avatar">
                {selectedUser.username[0]?.toUpperCase()}
              </div>
              <div className="header-user">
                <strong>{selectedUser.username}</strong>
                <span>Private conversation</span>
              </div>
            </header>
            <div className="messages-area">
              <div className="date-note">
                Messages are private between you and {selectedUser.username}
              </div>
              {messages.map((message) => (
                <Message
                  key={message._id}
                  message={message}
                  isMine={message.sender === user._id}
                />
              ))}
              <div ref={messageEndRef} />
            </div>
            {error && (
              <div className="chat-error">
                <span>{error}</span>
                <button onClick={() => setError("")}>
                  <X size={15} />
                </button>
              </div>
            )}
            <form className="message-composer" onSubmit={sendMessage}>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength="2000"
                placeholder="Type a message"
                aria-label="Message"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Send message"
              >
                <Send size={19} />
              </button>
            </form>
          </>
        ) : (
          <div className="welcome-panel">
            <div className="welcome-art">
              <MessageCircle size={42} />
            </div>
            <h1>Your conversations, in one place</h1>
            <p>
              Select someone from your contacts to start a private conversation.
            </p>
            <div className="welcome-bottom">
              Chatly · Simple real-time messaging
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
