import { Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { AuthRequest } from '../middleware/auth.middleware';
import * as UserModel from '../models/user.model';
import { sendResetEmail, sendOtpEmail } from '../utils/email.util';
import { signAccessToken, generateRefreshToken, refreshTokenExpiresAt } from '../utils/token.util';
import { Role } from '../types/auth.types';

const sqlDate = (ms: number) => new Date(Date.now() + ms).toISOString().slice(0, 19).replace('T', ' ');

async function issueOtp(userId: any, email: string) {
  const otp = crypto.randomInt(100000, 1000000).toString();
  await UserModel.saveOtp(userId, otp, sqlDate(5 * 60 * 1000));
  await sendOtpEmail(email, otp);
}

// Returns the user only if the email and password are both correct
async function checkCredentials(email: unknown, password: unknown) {
  if (typeof email !== 'string' || typeof password !== 'string') return null;
  const user = await UserModel.findUserByEmail(email.toLowerCase());
  if (!user || !user.is_active) return null;
  return (await bcrypt.compare(password, user.password)) ? user : null;
}

export async function register(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { name, email, password, confirmPassword, role } = req.body;
    if (!name || !email || !password || !confirmPassword) {
      res.status(400).json({ message: 'name, email, password and confirmPassword are required' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ message: 'Password and confirm password do not match' });
      return;
    }
    const assignedRole: Role =
      req.user?.role === Role.ADMIN && role === Role.ADMIN ? Role.ADMIN : Role.MODERATOR;
    const hashed = await bcrypt.hash(password, 12);
    const user = await UserModel.createUser(name, email.toLowerCase(), hashed, assignedRole);
    res.status(201).json({ message: 'User registered successfully', user });
  } catch (err: any) {
    if (err.code === 'ER_DUP_ENTRY') {
      res.status(409).json({ message: 'Email already in use' });
      return;
    }
    next(err);
  }
}

export async function login(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = await checkCredentials(req.body.email, req.body.password);
    if (!user) {
      res.status(401).json({ message: 'Invalid credentials' });
      return;
    }
    await issueOtp(user.id, user.email);
    res.status(200).json({ message: 'OTP sent to your email' });
  } catch (err) { next(err); }
}

export async function resendOtp(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = await checkCredentials(req.body.email, req.body.password);
    if (!user) {
      res.status(401).json({ message: 'Invalid credentials' });
      return;
    }
    await issueOtp(user.id, user.email);
    res.status(200).json({ message: 'OTP resent to your email' });
  } catch (err) { next(err); }
}

export async function verifyOtp(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { email, otp } = req.body;
    if (typeof email !== 'string' || typeof otp !== 'string' || !email || !otp) {
      res.status(400).json({ message: 'email and OTP are required' });
      return;
    }
    const user = await UserModel.findUserByOtp(otp);
    if (!user || user.email.toLowerCase() !== email.toLowerCase()) {
      res.status(401).json({ message: 'Invalid or expired OTP' });
      return;
    }
    await UserModel.clearOtp(user.id);
    const accessToken = signAccessToken({ userId: user.id, email: user.email, role: user.role });
    const refreshToken = generateRefreshToken();
    await UserModel.saveRefreshToken(user.id, refreshToken, refreshTokenExpiresAt());
    res.status(200).json({ accessToken, refreshToken });
  } catch (err) { next(err); }
}

export async function refresh(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      res.status(400).json({ message: 'refreshToken is required' });
      return;
    }
    const record = await UserModel.findRefreshToken(refreshToken);
    if (!record || !record.is_active) {
      res.status(401).json({ message: 'Invalid refresh token' });
      return;
    }
    if (new Date(record.expires_at) < new Date()) {
      await UserModel.deleteRefreshToken(refreshToken);
      res.status(401).json({ message: 'Refresh token expired' });
      return;
    }
    await UserModel.deleteRefreshToken(refreshToken);
    const accessToken = signAccessToken({ userId: record.user_id, email: record.email, role: record.role });
    const newRefresh = generateRefreshToken();
    await UserModel.saveRefreshToken(record.user_id, newRefresh, refreshTokenExpiresAt());
    res.status(200).json({ accessToken, refreshToken: newRefresh });
  } catch (err) { next(err); }
}

export async function logout(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) await UserModel.deleteRefreshToken(refreshToken);
    res.status(204).send();
  } catch (err) { next(err); }
}

export async function me(req: AuthRequest, res: Response) {
  res.status(200).json({ user: req.user });
}

export async function getUsers(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    res.status(200).json({ users: await UserModel.getAllUsers() });
  } catch (err) { next(err); }
}

export async function deleteUser(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;

    const target = await UserModel.findUserById(id);
    if (!target) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

  
    if (String(req.user?.userId) === String(target.id)) {
  res.status(400).json({ message: 'You cannot delete your own account' });
  return;
}


    if (target.role === Role.ADMIN) {
      const admins = await UserModel.countAdmins();
      if (admins <= 1) {
        res.status(400).json({ message: 'Cannot delete the last admin' });
        return;
      }
    }

    await UserModel.deleteUser(id);
    res.status(200).json({ message: 'User deleted successfully' });
  } catch (err) { next(err); }
}

export async function forgotPassword(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { email } = req.body;
    if (typeof email !== 'string' || !email) {
      res.status(400).json({ message: 'email is required' });
      return;
    }
    const address = email.toLowerCase();
    if (await UserModel.findUserByEmail(address)) {
      const token = crypto.randomBytes(32).toString('hex');
      await UserModel.saveResetToken(address, token, sqlDate(60 * 60 * 1000));
      await sendResetEmail(address, token);
    }
    res.status(200).json({ message: 'If that email exists, a reset link has been sent' });
  } catch (err) { next(err); }
}

export async function resetPassword(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { token, password, confirmPassword } = req.body;
    if (typeof token !== 'string' || typeof password !== 'string' || !token || !password) {
      res.status(400).json({ message: 'token, password and confirmPassword are required' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ message: 'Passwords do not match' });
      return;
    }
    const user = await UserModel.findUserByResetToken(token);
    if (!user) {
      res.status(400).json({ message: 'Invalid or expired reset link' });
      return;
    }
    await UserModel.clearResetToken(user.id, await bcrypt.hash(password, 12));
    res.status(200).json({ message: 'Password reset successfully' });
  } catch (err) { next(err); }
}