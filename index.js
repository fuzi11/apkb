// index.js
require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // Mengizinkan koneksi dari mana saja (HP/Web)
    methods: ["GET", "POST"]
  }
});

// Koneksi ke MongoDB
// Ganti process.env.MONGO_URI nanti dengan link asli atau file .env
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('Database Connected'))
  .catch(err => console.log(err));

// Buat Skema Pesan Sederhana
const MessageSchema = new mongoose.Schema({
  text: String,
  createdAt: { type: Date, default: Date.now }
});
const Message = mongoose.model('Message', MessageSchema);

// Logika Socket.io
io.on('connection', (socket) => {
  console.log(`User Connected: ${socket.id}`);

  // Saat user baru masuk, kirim history chat sebelumnya
  Message.find().sort({ createdAt: 1 }).limit(50).then(messages => {
    socket.emit('load_messages', messages);
  });

  // Saat ada pesan masuk dari client
  socket.on('send_message', async (data) => {
    // 1. Simpan ke database
    const newMessage = new Message({ text: data.text });
    await newMessage.save();

    // 2. Kirim ke SEMUA orang (termasuk pengirim)
    io.emit('receive_message', data);
  });

  socket.on('disconnect', () => {
    console.log('User Disconnected', socket.id);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`SERVER RUNNING ON PORT ${PORT}`);
});