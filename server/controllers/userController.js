import User from '../models/User.js';
export async function getUsers(req, res) {
  try {
    const users = await User.find({ _id: { $ne: req.user._id } }).select('_id username email createdAt').sort({ username: 1 });
    res.json({ users });
  } catch (error) { res.status(500).json({ message: 'Could not load users.' }); }
}
