import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { run, get, query } from '../config/database';
import { upload } from '../middleware/upload';
import https from 'https';

const router = Router();

// ── Helpers ───────────────────────────────────────────────────────────────────

async function getSetting(key: string): Promise<string | null> {
  const row = await get('SELECT setting_value FROM payment_settings WHERE setting_key = ?', [key]) as any;
  return row ? row.setting_value : null;
}

async function getPayPalToken(clientId: string, secret: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const auth = Buffer.from(`${clientId}:${secret}`).toString('base64');
    const body = 'grant_type=client_credentials';
    const opts = {
      hostname: 'api-m.sandbox.paypal.com',
      path: '/v1/oauth2/token',
      method: 'POST',
      headers: { 'Authorization': `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': body.length }
    };
    const req = https.request(opts, (res) => {
      let data = '';
      res.on('data', (c: string) => data += c);
      res.on('end', () => { try { resolve(JSON.parse(data).access_token); } catch (e) { reject(e); } });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function paypalRequest(clientId: string, secret: string, method: string, path: string, body?: object): Promise<any> {
  const token = await getPayPalToken(clientId, secret);
  return new Promise((resolve, reject) => {
    const bodyStr = body ? JSON.stringify(body) : '';
    const opts: any = {
      hostname: 'api-m.sandbox.paypal.com',
      path,
      method,
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(bodyStr || ' ') }
    };
    const req = https.request(opts, (res) => {
      let data = '';
      res.on('data', (c: string) => data += c);
      res.on('end', () => { try { resolve(JSON.parse(data)); } catch { resolve({}); } });
    });
    req.on('error', reject);
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

// ── Public: fetch payment settings for frontend ───────────────────────────────
router.get('/public-settings', async (_req: Request, res: Response) => {
  try {
    const rows = await query('SELECT setting_key, setting_value FROM payment_settings') as any[];
    const settings: Record<string, string> = {};
    for (const row of rows) {
      if (['paypal_user_link', 'paypal_coach_link', 'ewallet_phone', 'paypal_user_client_id', 'paypal_coach_client_id'].includes(row.setting_key)) {
        settings[row.setting_key] = row.setting_value;
      }
    }
    res.json({ settings });
  } catch { res.status(500).json({ message: 'Failed to fetch settings' }); }
});

// ── PayPal: Create Order ──────────────────────────────────────────────────────
router.post('/paypal/create-order', authenticateToken, async (req: any, res: Response) => {
  const { amount, plan, type } = req.body;
  try {
    const clientIdKey = type === 'coach' ? 'paypal_coach_client_id' : 'paypal_user_client_id';
    const secretKey = type === 'coach' ? 'paypal_coach_secret' : 'paypal_user_secret';
    const clientId = await getSetting(clientIdKey);
    const secret = await getSetting(secretKey);
    if (!clientId || !secret) {
      return res.status(503).json({ message: 'PayPal not configured by admin yet' });
    }
    const origin = req.headers.origin || 'http://localhost:5173';
    const order = await paypalRequest(clientId, secret, 'POST', '/v2/checkout/orders', {
      intent: 'CAPTURE',
      purchase_units: [{
        amount: { currency_code: 'USD', value: String(parseFloat(amount).toFixed(2)) },
        description: `FitWay ${type === 'coach' ? 'Coach Membership' : 'Premium'} - ${plan}`
      }],
      application_context: {
        return_url: `${origin}/payment/success?plan=${plan}&type=${type}&amount=${amount}`,
        cancel_url: `${origin}/payment/cancel`,
        brand_name: 'FitWay Hub',
        user_action: 'PAY_NOW'
      }
    });
    if (order.id) {
      res.json({ id: order.id });
    } else {
      res.status(500).json({ message: 'Failed to create PayPal order', detail: order });
    }
  } catch (err: any) {
    res.status(500).json({ message: 'Failed to create PayPal order', error: err.message });
  }
});

// ── PayPal: Capture Order ─────────────────────────────────────────────────────
router.post('/paypal/capture-order', authenticateToken, async (req: any, res: Response) => {
  const { orderId, plan, type, amount } = req.body;
  try {
    const clientIdKey = type === 'coach' ? 'paypal_coach_client_id' : 'paypal_user_client_id';
    const secretKey = type === 'coach' ? 'paypal_coach_secret' : 'paypal_user_secret';
    const clientId = await getSetting(clientIdKey);
    const secret = await getSetting(secretKey);
    if (!clientId || !secret) return res.status(503).json({ message: 'PayPal not configured' });

    const capture = await paypalRequest(clientId, secret, 'POST', `/v2/checkout/orders/${orderId}/capture`, {});
    if (capture.status === 'COMPLETED') {
      await run('INSERT INTO payments (user_id, type, plan, amount, payment_method, transaction_id, status) VALUES (?,?,?,?,?,?,?)',
        [req.user.id, type === 'coach' ? 'coach_membership' : 'premium', plan, amount, 'paypal', orderId, 'completed']);
      if (type === 'coach') {
        // PayPal/card coach payment → immediate activation
        await run('UPDATE users SET coach_membership_active = 1 WHERE id = ?', [req.user.id]);
      } else {
        await run('UPDATE users SET is_premium = 1 WHERE id = ?', [req.user.id]);
      }
      res.json({ message: 'Payment completed', status: 'COMPLETED' });
    } else {
      res.status(400).json({ message: 'Payment not completed', status: capture.status });
    }
  } catch (err: any) {
    res.status(500).json({ message: 'Failed to capture PayPal order', error: err.message });
  }
});

// ── Credit/Debit Card ─────────────────────────────────────────────────────────
router.post('/subscribe', authenticateToken, async (req: any, res: Response) => {
  const { plan, cardLast4, cardName } = req.body;
  if (!plan || !cardLast4 || !cardName) return res.status(400).json({ message: 'Plan, card details are required' });
  const amount = plan === 'annual' ? (14.99 * 12) : 19.99;
  try {
    await run('INSERT INTO payments (user_id, type, plan, amount, card_last4, card_name, payment_method, status) VALUES (?,?,?,?,?,?,?,?)',
      [req.user.id, 'premium', plan, amount, cardLast4, cardName, 'card', 'completed']);
    await run('UPDATE users SET is_premium = 1 WHERE id = ?', [req.user.id]);
    res.json({ message: 'Premium subscription activated', amount });
  } catch {
    res.status(500).json({ message: 'Failed to process payment' });
  }
});

// Card payment for coach membership → IMMEDIATE activation
router.post('/coach-membership', authenticateToken, async (req: any, res: Response) => {
  const { plan, cardLast4, cardName } = req.body;
  if (!plan || !cardLast4 || !cardName) return res.status(400).json({ message: 'Plan and card details are required' });
  if (req.user?.role !== 'coach' && req.user?.role !== 'admin') return res.status(403).json({ message: 'Coach access required' });
  const amount = plan === 'annual' ? (22.99 * 12) : 29.99;
  try {
    await run('INSERT INTO payments (user_id, type, plan, amount, card_last4, card_name, payment_method, status) VALUES (?,?,?,?,?,?,?,?)',
      [req.user.id, 'coach_membership', plan, amount, cardLast4, cardName, 'card', 'completed']);
    // Card = immediate
    await run('UPDATE users SET coach_membership_active = 1 WHERE id = ?', [req.user.id]);
    res.json({ message: 'Coach membership activated', amount, activated: true });
  } catch {
    res.status(500).json({ message: 'Failed to process payment' });
  }
});

// ── E-Wallet: Coach or User ───────────────────────────────────────────────────
// Coach e-wallet → PENDING (requires admin approval)
// User e-wallet → PENDING (requires admin approval)
router.post('/ewallet', authenticateToken, upload.single('proof'), async (req: any, res: Response) => {
  const { plan, type, walletType, senderNumber } = req.body;
  if (!plan || !type || !walletType || !senderNumber) return res.status(400).json({ message: 'All fields required' });
  if (!req.file) return res.status(400).json({ message: 'Payment proof screenshot is required' });
  const amount = type === 'coach'
    ? (plan === 'annual' ? (22.99 * 12) : 29.99)
    : (plan === 'annual' ? (14.99 * 12) : 19.99);
  const proofUrl = `/uploads/${req.file.filename}`;
  try {
    await run(
      'INSERT INTO payments (user_id, type, plan, amount, payment_method, proof_url, wallet_type, sender_number, status) VALUES (?,?,?,?,?,?,?,?,?)',
      [req.user.id, type === 'coach' ? 'coach_membership' : 'premium', plan, amount, 'ewallet', proofUrl, walletType, senderNumber, 'pending']
    );
    // E-wallet: DO NOT activate immediately — admin must approve
    res.json({
      message: 'Payment proof submitted. Your request is pending admin approval. You will be notified once approved.',
      proofUrl,
      status: 'pending'
    });
  } catch {
    res.status(500).json({ message: 'Failed to process e-wallet payment' });
  }
});

// ── Admin: Approve e-wallet payment ──────────────────────────────────────────
router.patch('/approve/:paymentId', authenticateToken, async (req: any, res: Response) => {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Admin only' });
  const { paymentId } = req.params;
  try {
    const payment = await get('SELECT * FROM payments WHERE id = ?', [paymentId]) as any;
    if (!payment) return res.status(404).json({ message: 'Payment not found' });
    await run('UPDATE payments SET status = ? WHERE id = ?', ['completed', paymentId]);
    if (payment.type === 'coach_membership') {
      await run('UPDATE users SET coach_membership_active = 1 WHERE id = ?', [payment.user_id]);
    } else if (payment.type === 'premium') {
      await run('UPDATE users SET is_premium = 1 WHERE id = ?', [payment.user_id]);
    }
    res.json({ message: 'Payment approved and account activated' });
  } catch {
    res.status(500).json({ message: 'Failed to approve payment' });
  }
});

// Admin: Reject e-wallet payment
router.patch('/reject/:paymentId', authenticateToken, async (req: any, res: Response) => {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Admin only' });
  const { paymentId } = req.params;
  try {
    await run('UPDATE payments SET status = ? WHERE id = ?', ['rejected', paymentId]);
    res.json({ message: 'Payment rejected' });
  } catch {
    res.status(500).json({ message: 'Failed to reject payment' });
  }
});

// ── Coaching Booking Payment: Create PayPal order for a booking ───────────────
router.post('/booking/paypal/create-order', authenticateToken, async (req: any, res: Response) => {
  const { bookingId, amount, coachName } = req.body;
  try {
    const clientId = await getSetting('paypal_user_client_id');
    const secret = await getSetting('paypal_user_secret');
    if (!clientId || !secret) return res.status(503).json({ message: 'PayPal not configured' });
    const origin = req.headers.origin || 'http://localhost:5173';
    const order = await paypalRequest(clientId, secret, 'POST', '/v2/checkout/orders', {
      intent: 'CAPTURE',
      purchase_units: [{
        amount: { currency_code: 'USD', value: String(parseFloat(amount).toFixed(2)) },
        description: `FitWay Coaching - ${coachName}`
      }],
      application_context: {
        return_url: `${origin}/app/coaching?booking_success=${bookingId}`,
        cancel_url: `${origin}/app/coaching?booking_cancel=${bookingId}`,
        brand_name: 'FitWay Hub',
        user_action: 'PAY_NOW'
      }
    });
    if (order.id) {
      res.json({ id: order.id });
    } else {
      res.status(500).json({ message: 'Failed to create order', detail: order });
    }
  } catch (err: any) {
    res.status(500).json({ message: 'Failed to create PayPal order', error: err.message });
  }
});

// Capture booking PayPal payment
router.post('/booking/paypal/capture', authenticateToken, async (req: any, res: Response) => {
  const { orderId, bookingId } = req.body;
  try {
    const clientId = await getSetting('paypal_user_client_id');
    const secret = await getSetting('paypal_user_secret');
    if (!clientId || !secret) return res.status(503).json({ message: 'PayPal not configured' });
    const capture = await paypalRequest(clientId, secret, 'POST', `/v2/checkout/orders/${orderId}/capture`, {});
    if (capture.status === 'COMPLETED') {
      await run('UPDATE coaching_bookings SET payment_status = ?, payment_transaction_id = ?, payment_method = ? WHERE id = ? AND user_id = ?',
        ['paid', orderId, 'paypal', bookingId, req.user.id]);
      res.json({ message: 'Booking payment completed', status: 'COMPLETED' });
    } else {
      res.status(400).json({ message: 'Payment not completed', status: capture.status });
    }
  } catch (err: any) {
    res.status(500).json({ message: 'Capture failed', error: err.message });
  }
});

// E-wallet proof for booking payment
router.post('/booking/ewallet', authenticateToken, upload.single('proof'), async (req: any, res: Response) => {
  const { bookingId, walletType, senderNumber } = req.body;
  if (!bookingId || !walletType || !senderNumber || !req.file) {
    return res.status(400).json({ message: 'All fields and proof screenshot required' });
  }
  const proofUrl = `/uploads/${req.file.filename}`;
  try {
    await run('UPDATE coaching_bookings SET payment_status = ?, payment_proof = ?, payment_method = ? WHERE id = ? AND user_id = ?',
      ['proof_submitted', proofUrl, `ewallet_${walletType}`, bookingId, req.user.id]);
    res.json({ message: 'Payment proof submitted. Coach will confirm once verified.', proofUrl });
  } catch {
    res.status(500).json({ message: 'Failed to submit proof' });
  }
});

// Coach confirms booking e-wallet payment
router.patch('/booking/confirm-payment/:bookingId', authenticateToken, async (req: any, res: Response) => {
  const { bookingId } = req.params;
  try {
    // Verify this booking belongs to this coach
    const booking = await get('SELECT * FROM coaching_bookings WHERE id = ? AND coach_id = ?', [bookingId, req.user.id]) as any;
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    await run('UPDATE coaching_bookings SET payment_status = ? WHERE id = ?', ['paid', bookingId]);
    res.json({ message: 'Payment confirmed' });
  } catch {
    res.status(500).json({ message: 'Failed to confirm payment' });
  }
});

export default router;
