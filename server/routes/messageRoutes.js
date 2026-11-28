import express from 'express';
import { getMessages, getChatList } from '../controllers/messageController.js';
import { protect } from '../middleware/authMiddleware.js';
const router = express.Router();
router.get('/chats', protect, getChatList);
router.get('/:userId', protect, getMessages);
export default router;
