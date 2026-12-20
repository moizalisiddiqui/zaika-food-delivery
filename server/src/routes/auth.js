import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/index.js';
import { auth, signToken, validate } from '../middleware/auth.js';
import { ApiError } from '../utils/errors.js';

const r = Router();
export const phoneRule = z.string().trim().regex(/^\+?[0-9\s-]{10,15}$/, 'Enter a valid phone number');
export const passwordRule = z.string().min(8, 'At least 8 characters').regex(/[A-Za-z]/, 'Must contain a letter').regex(/[0-9]/, 'Must contain a number');

r.post('/register', validate(z.object({
  name: z.string().trim().min(2), email: z.string().trim().email(), phone: phoneRule, password: passwordRule, address: z.string().trim().min(5),
})), async (req, res) => {
  const { name, email, phone, password, address } = req.body;
  if (await User.exists({ email: email.toLowerCase() })) throw new ApiError(409, 'An account with this email already exists');
  // Public registration is always "customer"; the role is never taken from the request.
  const user = await User.create({ name, email, phone, passwordHash: await bcrypt.hash(password, 10), role: 'customer', addresses: [{ label: 'Home', address }] });
  res.status(201).json({ token: signToken(user), user });
});

r.post('/login', validate(z.object({ email: z.string().email(), password: z.string().min(1) })), async (req, res) => {
  const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+passwordHash');
  if (!user || !user.isActive || !(await bcrypt.compare(req.body.password, user.passwordHash))) throw new ApiError(401, 'Invalid email or password');
  res.json({ token: signToken(user), user });
});

r.get('/me', auth, (req, res) => res.json({ user: req.user }));
r.post('/logout', auth, (_req, res) => res.json({ ok: true })); // JWT is stateless; client discards the token
export default r;
