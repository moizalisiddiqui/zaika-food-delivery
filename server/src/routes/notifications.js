import { Router } from 'express';
import { Notification } from '../models/index.js';
import { auth } from '../middleware/auth.js';

const r = Router();
r.use(auth);
r.get('/', async (req, res) => res.json(await Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(30)));
r.patch('/read-all', async (req, res) => { await Notification.updateMany({ userId: req.user._id }, { isRead: true }); res.json({ ok: true }); });
r.patch('/:id/read', async (req, res) => res.json(await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { isRead: true }, { new: true })));
export default r;
