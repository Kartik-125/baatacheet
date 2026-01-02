import { useEffect, useState } from "react";
import socket from "./socket";
import "./App.css";

function App() {
  const [username, setUsername] = useState("");
  const [room, setRoom] = useState("");
  const [joined, setJoined] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [typingUser, setTypingUser] = useState("");
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    socket.on("receiveMessage", (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    socket.on("typing", (user) => setTypingUser(user));
    socket.on("stopTyping", () => setTypingUser(""));
    socket.on("onlineUsers", (users) => setOnlineUsers(users));

    return () => socket.off();
  }, []);

  const joinRoom = () => {
    if (username && room) {
      socket.emit("joinRoom", { username, room });
      setJoined(true);
    }
  };

  const sendMessage = () => {
    if (message.trim()) {
      socket.emit("sendMessage", {
        username,
        text: message,
        room,
      });
      setMessage("");
      socket.emit("stopTyping", room);
    }
  };

  const sendFile = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      socket.emit("sendFile", {
        username,
        room,
        file: reader.result,
        fileType: file.type,
      });
    };
    reader.readAsDataURL(file);
  };

  if (!joined) {
    return (
      <div className="join-container">
        <h2>Join Chat</h2>
        <input placeholder="Username" onChange={(e) => setUsername(e.target.value)} />
        <input placeholder="Room" onChange={(e) => setRoom(e.target.value)} />
        <button onClick={joinRoom}>Enter</button>
      </div>
    );
  }

  return (
    <div className={`chat-container ${darkMode ? "dark" : ""}`}>
      <div className="chat-header">
        <h3>{room}</h3>
        <button onClick={() => setDarkMode(!darkMode)}>
          {darkMode ? "☀️" : "🌙"}
        </button>
      </div>

      <div className="main">
        <div className="users">
          <h4>Online</h4>
          {onlineUsers.map((u, i) => (
            <p key={i}>🟢 {u}</p>
          ))}
        </div>

        <div className="chat">
          <div className="messages">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`msg ${msg.username === username ? "sent" : "recv"}`}
              >
                {msg.text && <p>{msg.text}</p>}

                {msg.file && msg.fileType?.startsWith("image") && (
                  <img src={msg.file} alt="img" />
                )}

                {msg.file && !msg.fileType?.startsWith("image") && (
                  <a href={msg.file} download>
                    Download File
                  </a>
                )}

                {msg.username === username && (
                  <span className="tick">✔✔</span>
                )}
              </div>
            ))}
          </div>

          {typingUser && <p className="typing">{typingUser} is typing...</p>}

          <div className="input-box">
            <input
              value={message}
              placeholder="Type a message"
              onChange={(e) => {
                setMessage(e.target.value);
                socket.emit("typing", { username, room });
              }}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            />

            <input
              type="file"
              onChange={(e) => sendFile(e.target.files[0])}
            />

            <button onClick={sendMessage}>➤</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
