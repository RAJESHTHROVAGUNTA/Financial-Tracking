import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { endSession, startSession } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

// Hashing is slow on purpose. Tests sign up many users, so only they use a cheap setting.
const HASH_ROUNDS = env.NODE_ENV === 'test' ? 4 : 12;
// Compared when the email is unknown, so both failures take a similar time to answer.
const DUMMY_HASH = bcrypt.hashSync('no-such-user', HASH_ROUNDS);

const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email });

export async function register(req, res) {
  const { name, email, password } = req.valid.body;
  const passwordHash = await bcrypt.hash(password, HASH_ROUNDS);
  let user;
  try {
    user = await User.create({ name, email, passwordHash });
  } catch (error) {
    // The unique index decides, so two simultaneous sign-ups cannot both succeed.
    if (error.code === 11000) {
      throw new AppError(409, 'An account with this email already exists', {
        email: 'This email is already registered',
      });
    }
    throw error;
  }
  startSession(res, user.id);
  res.status(201).json({ user: publicUser(user) });
}

export async function login(req, res) {
  const { email, password } = req.valid.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  const matches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  // One message for both cases, so the form does not reveal which emails have accounts.
  if (!user || !matches) throw new AppError(401, 'Incorrect email or password');
  startSession(res, user.id);
  res.json({ user: publicUser(user) });
}

export function logout(_req, res) {
  endSession(res);
  res.status(204).end();
}

export async function me(req, res) {
  const user = await User.findById(req.userId);
  if (!user) throw new AppError(401, 'Please log in to continue');
  res.json({ user: publicUser(user) });
}
