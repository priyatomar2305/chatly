import mongoose from 'mongoose';
import Message from '../models/Message.js';
import User from '../models/User.js';

function validId(id) { return mongoose.Types.ObjectId.isValid(id); }

export async function getMessages(req, res) {
  try {
    const { userId } = req.params;
    if (!validId(userId) || String(req.user._id) === userId) return res.status(400).json({ message: 'Invalid conversation.' });
    const otherUser = await User.findById(userId).select('_id');
    if (!otherUser) return res.status(404).json({ message: 'User not found.' });
    const myId = req.user._id;
    const messages = await Message.find({ $or: [
      { sender: myId, receiver: userId }, { sender: userId, receiver: myId }
    ] }).sort({ createdAt: 1 }).lean();
    res.json({ messages: messages.map(m => ({ ...m, _id: String(m._id), sender: String(m.sender), receiver: String(m.receiver) })) });
  } catch (error) { res.status(500).json({ message: 'Could not load messages.' }); }
}

export async function getChatList(req, res) {
  try {
    const myId = String(req.user._id);
    const messages = await Message.find({ $or: [{ sender: myId }, { receiver: myId }] }).sort({ createdAt: -1 }).lean();
    const latestByUser = new Map();
    for (const message of messages) {
      const otherId = String(message.sender) === myId ? String(message.receiver) : String(message.sender);
      if (!latestByUser.has(otherId)) latestByUser.set(otherId, message);
    }
    const ids = [...latestByUser.keys()];
    const users = await User.find({ _id: { $in: ids } }).select('_id username email').lean();
    const userMap = new Map(users.map(user => [String(user._id), user]));
    const chats = ids.map(userId => {
      const last = latestByUser.get(userId);
      return { user: userMap.get(userId), lastMessage: {
        _id: String(last._id), sender: String(last.sender), receiver: String(last.receiver),
        message: last.message, createdAt: last.createdAt
      } };
    }).filter(chat => chat.user);
    res.json({ chats });
  } catch (error) { res.status(500).json({ message: 'Could not load chat list.' }); }
}
