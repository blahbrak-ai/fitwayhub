import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserModel } from '../models/User';
import { get, run } from '../config/database';

export const register = async (req: Request, res: Response) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });
    const existing = await UserModel.findByEmail(email);
    if (existing) return res.status(409).json({ message: 'User already exists' });
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await UserModel.create(email, hashedPassword);
    if (name) await run('UPDATE users SET name = ? WHERE id = ?', [name, user.id]);
    const secret = process.env.JWT_SECRET || 'your-secret-key';
    const token = jwt.sign({ id: user.id, email: user.email }, secret, { expiresIn: '30d' });
    const fullUser = await get('SELECT id, name, email, role, avatar, is_premium, coach_membership_active, points, steps, step_goal, height, weight, gender, created_at FROM users WHERE id = ?', [user.id]);
    res.status(201).json({ message: 'User registered successfully', token, user: fullUser });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });
    const user = await UserModel.findByEmail(email) || await UserModel.findByUsername(email);
    if (!user || !user.password) return res.status(401).json({ message: 'Invalid credentials' });
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });
    const secret = process.env.JWT_SECRET || 'your-secret-key';
    const token = jwt.sign({ id: user.id, email: user.email }, secret, { expiresIn: '30d' });
    const fullUser = await get('SELECT id, name, email, role, avatar, is_premium, coach_membership_active, points, steps, step_goal, height, weight, gender, created_at FROM users WHERE id = ?', [user.id]);
    res.json({ message: 'Login successful', token, user: fullUser });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
};

export const forgotPassword = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required' });
    const user = await UserModel.findByEmail(email);
    if (!user) return res.json({ message: 'If email exists, reset link has been sent' });
    const secret = process.env.JWT_SECRET || 'your-secret-key';
    const resetToken = jwt.sign({ id: user.id, email: user.email, reset: true }, secret, { expiresIn: '1h' });
    await UserModel.setResetToken(user.id, resetToken, 3600000);
    console.log(`Password reset token for ${email}: ${resetToken}`);
    return res.json({ message: 'Password reset token generated', resetToken, resetUrl: `/auth/reset-password?token=${resetToken}` });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const resetPassword = async (req: Request, res: Response) => {
  try {
    const token = req.body.token || req.body.resetToken;
    const newPassword = req.body.newPassword;
    if (!token || !newPassword) return res.status(400).json({ message: 'Token and new password are required' });
    const user = await UserModel.findByResetToken(token);
    if (!user) return res.status(401).json({ message: 'Invalid or expired reset token' });
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await UserModel.updatePassword(user.id, hashedPassword);
    return res.json({ message: 'Password reset successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const loginWithRememberToken = async (req: Request, res: Response) => {
  try {
    const { rememberToken } = req.body;
    if (!rememberToken) return res.status(400).json({ message: 'Remember token is required' });
    const user = await UserModel.findByRememberToken(rememberToken);
    if (!user) return res.status(401).json({ message: 'Invalid remember token' });
    const secret = process.env.JWT_SECRET || 'your-secret-key';
    const token = jwt.sign({ id: user.id, email: user.email }, secret, { expiresIn: '1d' });
    const { password: _, ...userWithoutPassword } = user;
    res.json({ message: 'Auto-login successful', token, user: userWithoutPassword });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateProfile = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    const { height, weight, gender, name, avatar } = req.body;
    const result = await UserModel.updateProfile(userId, { height, weight, gender, name, avatar });
    if (result === null) return res.status(400).json({ message: 'No profile fields provided' });
    const updated = await UserModel.findById(userId);
    const { password: _, ...userWithoutPassword } = updated || {} as any;
    res.json({ message: 'Profile updated', user: userWithoutPassword });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const addOfflineSteps = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    // Accept both single entry and batch array
    const body = req.body;
    const entries: any[] = Array.isArray(body) ? body : [body];

    let synced = 0;
    for (const entry of entries) {
      const { steps, date, caloriesBurned, distanceKm, trackingMode, notes } = entry;
      if (!steps || !date) continue;

      // Upsert — if entry already exists for that date, accumulate steps
      const existing: any = await get('SELECT id, steps FROM steps_entries WHERE user_id = ? AND date = ?', [userId, date]);
      if (existing) {
        const newSteps = Math.max(existing.steps, steps); // take highest value to avoid doubling
        await run(
          'UPDATE steps_entries SET steps = ?, calories_burned = COALESCE(?, calories_burned), distance_km = COALESCE(?, distance_km), tracking_mode = COALESCE(?, tracking_mode), notes = COALESCE(?, notes) WHERE user_id = ? AND date = ?',
          [newSteps, caloriesBurned || null, distanceKm || null, trackingMode || null, notes || null, userId, date]
        );
      } else {
        await run(
          'INSERT INTO steps_entries (user_id, date, steps, calories_burned, distance_km, tracking_mode, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [userId, date, steps, caloriesBurned || null, distanceKm || null, trackingMode || 'manual', notes || null]
        );
      }

      // Update the user's overall steps to the most recent day's total
      await run('UPDATE users SET steps = ?, last_sync = NOW() WHERE id = ?', [steps, userId]);
      synced++;
    }

    res.json({ message: `Synced ${synced} entr${synced === 1 ? 'y' : 'ies'}`, synced });
  } catch (error) {
    console.error('addOfflineSteps error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
