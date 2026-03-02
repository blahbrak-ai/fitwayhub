import { Request, Response } from 'express';
import { get, run } from '../config/database';

export const saveSession = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    const { startTime, endTime, totalSteps, totalDistanceKm, calories, path } = req.body;
    if (totalSteps != null && (typeof totalSteps !== 'number' || totalSteps < 0)) return res.status(400).json({ message: 'Invalid totalSteps' });
    if (totalDistanceKm != null && (typeof totalDistanceKm !== 'number' || totalDistanceKm < 0)) return res.status(400).json({ message: 'Invalid totalDistanceKm' });
    if (calories != null && (typeof calories !== 'number' || calories < 0)) return res.status(400).json({ message: 'Invalid calories' });
    if (path != null && !Array.isArray(path)) return res.status(400).json({ message: 'Invalid path data' });
    const userRow: any = await get('SELECT is_premium FROM users WHERE id = ?', [userId]);
    if (!userRow || !userRow.is_premium) return res.status(403).json({ message: 'Premium feature. Upgrade required.' });
    const { insertId } = await run(
      'INSERT INTO premium_sessions (user_id, start_time, end_time, total_steps, total_distance_km, calories, path_json) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [userId, startTime || null, endTime || null, totalSteps ?? 0, totalDistanceKm ?? 0, calories ?? 0, JSON.stringify(path || [])]
    );
    return res.json({ ok: true, sessionId: insertId });
  } catch (err) {
    console.error('saveSession error', err);
    return res.status(500).json({ message: 'Failed to save session' });
  }
};
