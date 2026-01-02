const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

const users = {};

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("joinRoom", ({ username, room }) => {
    socket.join(room);
    users[socket.id] = { username, room };

    io.to(room).emit(
      "onlineUsers",
      Object.values(users)
        .filter((u) => u.room === room)
        .map((u) => u.username)
    );
  });

  socket.on("sendMessage", (msg) => {
    io.to(msg.room).emit("receiveMessage", {
      ...msg,
      status: "delivered",
    });
  });

  socket.on("typing", ({ username, room }) => {
    socket.to(room).emit("typing", username);
  });

  socket.on("stopTyping", (room) => {
    socket.to(room).emit("stopTyping");
  });

  socket.on("sendFile", (data) => {
    io.to(data.room).emit("receiveMessage", data);
  });

  socket.on("disconnect", () => {
    const user = users[socket.id];
    if (user) {
      delete users[socket.id];
      io.to(user.room).emit(
        "onlineUsers",
        Object.values(users)
          .filter((u) => u.room === user.room)
          .map((u) => u.username)
      );
    }
  });
});

server.listen(5000, () => {
  console.log("Server running on port 5000");
});
