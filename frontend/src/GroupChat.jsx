import { io } from "socket.io-client";
import { useState, useEffect, useRef } from "react";
import ReportModal from "./ReportModal";
import "./GroupChat.css";

function GroupChat({ groupId, userId, token, onBack, onRestricted, onLoggedOut }) {
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const messagesEndRef = useRef(null);


  const apiUrl = `/api/groups/${groupId}/messages`;

    async function fetchMessages() {
    try {
      const response = await fetch(apiUrl, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (response.status === 401) {
        onLoggedOut();
        return;
      }
      if (response.status === 403 && data.error === 'account_restricted') {
        onRestricted();      // app fetches /api/me again and sees the new status
        return;
      }

      if (!response.ok) {
        throw new Error(data.error || "Failed to load messages.");
      }

      setMessages((prev) => {
        const newMessages = prev.filter(
          (msg) => !data.some((m) => m.id === msg.id)
        );
        return [...data, ...newMessages];
      });



      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }


  useEffect(() => {
    setMessages([]);
    setLoading(true);

    fetchMessages();

    const socket = io("http://localhost:3000", {
      auth: { token }
    });

    socket.on("connect", () => {
      socket.emit("join_group", groupId);
      fetchMessages();
    });

    socket.on("new_message", (newMessage) => {
      setMessages((prev) => {
        if (prev.some((msg) => msg.id === newMessage.id)) {
            return prev;
        }
        return [...prev, newMessage];
      });
    });

    socket.on("account_restricted", () => { onRestricted(); });

    socket.on("join_error", (message) => { setError(message); });

    socket.on("connect_error", () => { setError("Could not connect to chat server."); });
    
    return () => socket.disconnect();  
  }, [groupId, token]);

  //Scroll to the latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth"
    });
  }, [messages.length, groupId]);

  //Send a new message
  async function sendMessage(e) {
    e.preventDefault();

    if (message.trim() === "" || sending) {
      return;
    }

    setSending(true);
    setError("");

    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          content: message.trim()
        })
      });

      if (!response.ok) {
        if (response.status === 401) {        // login expired
          onLoggedOut();
          return;
        }

        const data = await response.json();

        if (response.status === 403 && data.error === "account_restricted") {
          onRestricted();                      // App shows the under-review / blocked card
          return;
        }

        throw new Error(data.error || "Failed to send message.");
      }


      const newMessage = await response.json();

      setMessages((prev) => {
        if (prev.some((msg) => msg.id === newMessage.id)) {
          return prev;
        }
        return [...prev, newMessage];
      });

      setMessage("");

    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  //Format the message time
  function formatTime(time) {
    return new Date(time).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  return (
    <div className="group-chat">

      <div className="chat-header">
        <button className="chat-back-button" onClick={onBack}>
          ← Back
        </button>

        <h2>Group Chat</h2>
        <button className="report-button" onClick={() => setReportOpen(true)}>
          Report user
        </button>

      </div>

      {error && (
        <p className="chat-error">{error}</p>
      )}

      <div className="chat-messages">

        {loading && (
          <p className="chat-empty">Loading messages...</p>
        )}

        {!loading && !error && messages.length === 0 && (
          <p className="chat-empty">
            No messages yet. Start the conversation!
          </p>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={
              Number(msg.user_id) === Number(userId)
                ? "chat-message own-message"
                : "chat-message other-message"
            }
          >
            <span className="sender-name">
              {Number(msg.user_id) === Number(userId)
                ? "You"
                : msg.sender_name}
            </span>

            <div className="message-bubble">
              {msg.content}
            </div>

            <span className="message-time">
              {formatTime(msg.sent_at)}
            </span>
          </div>
        ))}

        <div ref={messagesEndRef} />
      </div>

      <form className="chat-input" onSubmit={sendMessage}>
        <input
          type="text"
          placeholder="Type a message..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          disabled={sending}
        />

        <button
          type="submit"
          disabled={message.trim() === "" || sending}
        >
          {sending ? "Sending..." : "Send"}
        </button>
      </form>

      {reportOpen && (
        <ReportModal
          messages={messages}
          userId={userId}
          groupId={groupId}
          token={token}
          onClose={() => setReportOpen(false)}
        />
      )}
    </div>
  );

}

export default GroupChat;