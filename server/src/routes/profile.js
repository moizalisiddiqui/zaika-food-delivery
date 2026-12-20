import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/index.js';
import { auth, validate } from '../middleware/auth.js';
import { ApiError } from '../utils/errors.js';
import { phoneRule, passwordRule } from './auth.js';

const r = Router();
r.use(auth);
r.get('/', (req, res) => res.json(req.user));
// Whitelisted fields only: role, email and restaurantId cannot be changed here.
r.put('/', validate(z.object({
  name: z.string().trim().min(2).optional(),
  phone: phoneRule.optional(),
  profileImage: z.string().url().or(z.literal('')).optional(),
  addresses: z.array(z.object({ label: z.string().trim().min(1), address: z.string().trim().min(5) })).max(5).optional(),
  vehicleType: z.string().trim().max(30).optional(),
  vehicleNumber: z.string().trim().max(20).optional(),
}).strict()), async (req, res) => {
  const { vehicleType, vehicleNumber, ...rest } = req.body;
  Object.assign(req.user, rest);
  if (req.user.role === 'rider') {
    if (vehicleType !== undefined) req.user.rider.vehicleType = vehicleType;
    if (vehicleNumber !== undefined) req.user.rider.vehicleNumber = vehicleNumber;
  }
  await req.user.save();
  res.json(req.user);
});
r.put('/password', validate(z.object({ currentPassword: z.string(), newPassword: passwordRule })), async (req, res) => {
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await bcrypt.compare(req.body.currentPassword, user.passwordHash))) throw new ApiError(400, 'Current password is incorrect');
  user.passwordHash = await bcrypt.hash(req.body.newPassword, 10);
  await user.save();
  res.json({ ok: true });
});
export default r;
