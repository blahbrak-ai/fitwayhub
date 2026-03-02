import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { get, run, query } from '../config/database';

const router = Router();

const adminOnly = (req: any, res: Response, next: any) => {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Admin access required' });
  next();
};

router.get('/users', authenticateToken, adminOnly, async (_req: Request, res: Response) => {
  try {
    const users = await query('SELECT id, name, email, role, avatar, is_premium, points, steps, height, weight, gender, created_at FROM users ORDER BY created_at DESC');
    res.json({ users });
  } catch { res.status(500).json({ message: 'Failed to fetch users' }); }
});

router.patch('/users/:id/role', authenticateToken, adminOnly, async (req: any, res: Response) => {
  const { id } = req.params;
  const { role } = req.body;
  if (!['user', 'coach', 'admin'].includes(role)) return res.status(400).json({ message: 'Invalid role' });
  await run('UPDATE users SET role = ? WHERE id = ?', [role, id]);
  res.json({ message: 'Role updated' });
});

router.patch('/users/:id/premium', authenticateToken, adminOnly, async (req: any, res: Response) => {
  const { id } = req.params;
  const { is_premium } = req.body;
  await run('UPDATE users SET is_premium = ? WHERE id = ?', [is_premium ? 1 : 0, id]);
  res.json({ message: 'Premium status updated' });
});

router.delete('/users/:id', authenticateToken, adminOnly, async (req: any, res: Response) => {
  await run('DELETE FROM users WHERE id = ?', [req.params.id]);
  res.json({ message: 'User deleted' });
});

router.post('/users/:id/add-points', authenticateToken, adminOnly, async (req: any, res: Response) => {
  const { id } = req.params;
  const { points } = req.body;
  await run('UPDATE users SET points = points + ? WHERE id = ?', [points || 0, id]);
  res.json({ message: 'Points added' });
});

router.post('/gifts', authenticateToken, adminOnly, async (req: any, res: Response) => {
  const { user_id, title, description, type, value } = req.body;
  const { insertId } = await run('INSERT INTO gifts (user_id, admin_id, title, description, type, value) VALUES (?, ?, ?, ?, ?, ?)', [user_id, req.user.id, title, description, type, value]);
  if (type === 'premium') await run('UPDATE users SET is_premium = 1 WHERE id = ?', [user_id]);
  if (type === 'points' && value) await run('UPDATE users SET points = points + ? WHERE id = ?', [value, user_id]);
  res.json({ gift: { id: insertId, user_id, title, type, value } });
});

router.get('/gifts', authenticateToken, adminOnly, async (_req: any, res: Response) => {
  try {
    const gifts = await query(`SELECT g.*, u.name as user_name, u.email as user_email FROM gifts g LEFT JOIN users u ON g.user_id = u.id ORDER BY g.created_at DESC`);
    res.json({ gifts });
  } catch { res.status(500).json({ message: 'Failed to fetch gifts' }); }
});

router.get('/ads', authenticateToken, adminOnly, async (_req: any, res: Response) => {
  try {
    const ads = await query(`SELECT a.*, u.name as coach_name, u.email as coach_email, u.avatar as coach_avatar FROM coach_ads a LEFT JOIN users u ON a.coach_id = u.id ORDER BY a.created_at DESC`);
    res.json({ ads });
  } catch { res.status(500).json({ message: 'Failed to fetch ads' }); }
});

router.patch('/ads/:id/status', authenticateToken, adminOnly, async (req: any, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;
  if (!['active', 'pending', 'rejected'].includes(status)) return res.status(400).json({ message: 'Invalid status' });
  try {
    await run('UPDATE coach_ads SET status = ?, updated_at = NOW() WHERE id = ?', [status, id]);
    res.json({ message: `Ad ${status}` });
  } catch { res.status(500).json({ message: 'Failed to update ad status' }); }
});

router.delete('/ads/:id', authenticateToken, adminOnly, async (req: any, res: Response) => {
  try {
    await run('DELETE FROM coach_ads WHERE id = ?', [req.params.id]);
    res.json({ message: 'Ad deleted' });
  } catch { res.status(500).json({ message: 'Failed to delete ad' }); }
});

router.get('/payments', authenticateToken, adminOnly, async (_req: any, res: Response) => {
  try {
    const payments = await query(`SELECT p.*, u.name as user_name, u.email as user_email FROM payments p LEFT JOIN users u ON p.user_id = u.id ORDER BY p.created_at DESC`);
    res.json({ payments });
  } catch { res.status(500).json({ message: 'Failed to fetch payments' }); }
});

export default router;

// ── Payment Settings ──────────────────────────────────────────────────────────

// GET all payment settings
router.get('/payment-settings', authenticateToken, adminOnly, async (_req: any, res: Response) => {
  try {
    const rows = await query('SELECT setting_key, setting_value FROM payment_settings') as any[];
    const settings: Record<string, string> = {};
    for (const row of rows) settings[row.setting_key] = row.setting_value;
    res.json({ settings });
  } catch { res.status(500).json({ message: 'Failed to fetch payment settings' }); }
});

// PUT payment settings (upsert each key)
router.put('/payment-settings', authenticateToken, adminOnly, async (req: any, res: Response) => {
  const allowed = [
    'paypal_user_link',
    'paypal_coach_link',
    'ewallet_phone',
    'paypal_user_client_id',
    'paypal_coach_client_id',
    'paypal_user_secret',
    'paypal_coach_secret',
  ];
  try {
    const body = req.body as Record<string, string>;
    for (const key of Object.keys(body)) {
      if (!allowed.includes(key)) continue;
      await run(
        'INSERT INTO payment_settings (setting_key, setting_value) VALUES (?,?) ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value), updated_at=NOW()',
        [key, body[key]]
      );
    }
    res.json({ message: 'Payment settings saved' });
  } catch (err) { res.status(500).json({ message: 'Failed to save payment settings' }); }
});
