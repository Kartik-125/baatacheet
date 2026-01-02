const Message = require("./models/Message");

module.exports = (io) => {
  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    // Join room
    socket.on("joinRoom", async ({ username, room }) => {
      socket.username = username;
      socket.room = room;

      socket.join(room);

      // Send old messages of that room
      const messages = await Message.find({ room });
      socket.emit("chatHistory", messages);

      // Notify others
      socket.to(room).emit("receiveMessage", {
        username: "System",
        text: `${username} joined the room`,
        room,
      });
    });

    // Send message to room
    socket.on("sendMessage", async ({ username, text, room }) => {
      const message = new Message({ username, text, room });
      await message.save();

      io.to(room).emit("receiveMessage", message);
    });

    socket.on("disconnect", () => {
      if (socket.room && socket.username) {
        socket.to(socket.room).emit("receiveMessage", {
          username: "System",
          text: `${socket.username} left the room`,
          room: socket.room,
        });
      }
      console.log("User disconnected:", socket.id);
    });
  });
};
