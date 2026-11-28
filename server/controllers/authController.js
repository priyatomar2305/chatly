import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { getIO } from '../socket/socket.js';

function setTokenCookie(res, userId) {
  const token = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.cookie('token', token, {
    httpOnly: true, secure: process.env.COOKIE_SECURE === 'true',
    sameSite: 'none', maxAge: 7 * 24 * 60 * 60 * 1000, path: '/'
  });
}

function publicUser(user) {
  return { _id: String(user._id), username: user.username, email: user.email, createdAt: user.createdAt };
}

export async function signup(req, res) {
  try {
    const username = String(req.body.username || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (username.length < 2 || username.length > 30) return res.status(400).json({ message: 'Username must be 2 to 30 characters.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: 'Enter a valid email.' });
    if (password.length < 6 || password.length > 72) return res.status(400).json({ message: 'Password must be 6 to 72 characters.' });
    if (await User.findOne({ email })) return res.status(409).json({ message: 'Email is already registered.' });
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ username, email, password: hashedPassword });
    setTokenCookie(res, String(user._id));
    getIO()?.emit('newUser', publicUser(user));
    return res.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'Email is already registered.' });
    return res.status(500).json({ message: 'Signup failed.' });
  }
}

export async function login(req, res) {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required.' });
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ message: 'Incorrect email or password.' });
    setTokenCookie(res, String(user._id));
    return res.json({ user: publicUser(user) });
  } catch (error) { return res.status(500).json({ message: 'Login failed.' }); }
}

export function logout(req, res) {
  res.clearCookie('token', { httpOnly: true, secure: process.env.COOKIE_SECURE === 'true', sameSite: 'lax', path: '/' });
  return res.json({ message: 'Logged out.' });
}

export function currentUser(req, res) { return res.json({ user: publicUser(req.user) }); }
