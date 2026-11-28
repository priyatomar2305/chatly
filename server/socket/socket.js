import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Message from '../models/Message.js';

let io;
const roomForUsers = (firstId, secondId) => [String(firstId), String(secondId)].sort().join('_');

export function setupSocket(server) {
  const { Server } = requireSocket();
  io = new Server(server, {
    cors: { origin: process.env.CLIENT_URL, credentials: true }
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.headers.cookie?.split('; ').find(row => row.startsWith('token='))?.split('=').slice(1).join('=');
      if (!token) return next(new Error('Unauthorized'));
      const decoded = jwt.verify(decodeURIComponent(token), process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).select('_id username');
      if (!user) return next(new Error('Unauthorized'));
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', socket => {
    const userId = String(socket.user._id);
    socket.join(userId);

    socket.on('joinRoom', async (otherUserId, callback) => {
      try {
        if (typeof otherUserId !== 'string' || !/^[a-fA-F0-9]{24}$/.test(otherUserId) || otherUserId === userId) {
          return callback?.({ ok: false, message: 'Invalid conversation.' });
        }
        const otherUser = await User.findById(otherUserId).select('_id');
        if (!otherUser) return callback?.({ ok: false, message: 'User not found.' });
        socket.join(roomForUsers(userId, otherUserId));
        callback?.({ ok: true });
      } catch (error) {
        callback?.({ ok: false, message: 'Could not open conversation.' });
      }
    });

    socket.on('sendMessage', async (data, callback) => {
      try {
        const receiverId = data?.receiverId;
        const messageText = typeof data?.message === 'string' ? data.message.trim() : '';
        if (!receiverId || !/^[a-fA-F0-9]{24}$/.test(receiverId) || receiverId === userId) {
          return callback?.({ ok: false, message: 'Invalid recipient.' });
        }
        if (!messageText || messageText.length > 2000) {
          return callback?.({ ok: false, message: 'Message must be between 1 and 2000 characters.' });
        }
        const receiver = await User.findById(receiverId).select('_id');
        if (!receiver) return callback?.({ ok: false, message: 'Recipient not found.' });
        const saved = await Message.create({ sender: userId, receiver: receiverId, message: messageText });
        const message = {
          _id: String(saved._id), sender: userId, receiver: receiverId,
          message: saved.message, createdAt: saved.createdAt
        };
        // Deliver only to the two participants' authenticated private rooms.
        io.to(userId).to(receiverId).emit('receiveMessage', message);
        callback?.({ ok: true, message });
      } catch (error) {
        callback?.({ ok: false, message: 'Message could not be sent.' });
      }
    });
  });
  return io;
}

export function getIO() { return io; }

// Keep Socket.IO's server import explicit and compatible with ES Modules.
function requireSocket() { return { Server: SocketServer }; }
import { Server as SocketServer } from 'socket.io';
