import { Request, Response } from 'express';
import { query, get, run } from '../config/database';

export const getChatHistory = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const otherUserId = req.params.userId;
    const messages = await query(`
      SELECT m.*, s.name as sender_name, s.avatar as sender_avatar
      FROM messages m JOIN users s ON m.sender_id = s.id
      WHERE ((m.sender_id = ? AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = ?))
        AND m.challenge_id IS NULL AND m.group_id IS NULL
      ORDER BY m.created_at ASC
    `, [userId, otherUserId, otherUserId, userId]);
    res.json({ messages });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch chat history' });
  }
};

export const getChallengeMessages = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const challengeId = req.params.challengeId;
    const participantCheck = await get('SELECT id FROM challenge_participants WHERE challenge_id = ? AND user_id = ?', [challengeId, userId]);
    if (!participantCheck) {
      try { await run('INSERT IGNORE INTO challenge_participants (challenge_id, user_id) VALUES (?, ?)', [challengeId, userId]); } catch {}
    }
    const messages = await query(`
      SELECT m.*, s.name as sender_name, s.avatar as sender_avatar
      FROM messages m JOIN users s ON m.sender_id = s.id
      WHERE m.challenge_id = ? ORDER BY m.created_at ASC
    `, [challengeId]);
    res.json({ messages });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch challenge messages' });
  }
};

export const sendMessage = async (req: Request, res: Response) => {
  try {
    const senderId = (req as any).user.id;
    const { receiverId, challengeId, content } = req.body;
    const mediaUrl = req.file ? `/uploads/${req.file.filename}` : null;
    if ((!receiverId && !challengeId) || (!content && !mediaUrl)) return res.status(400).json({ message: 'Receiver ID or Challenge ID and content/media are required' });
    let insertId: number;
    if (challengeId) {
      try { await run('INSERT IGNORE INTO challenge_participants (challenge_id, user_id) VALUES (?, ?)', [challengeId, senderId]); } catch {}
      ({ insertId } = await run('INSERT INTO messages (sender_id, challenge_id, content, media_url) VALUES (?, ?, ?, ?)', [senderId, challengeId, content, mediaUrl]));
    } else {
      ({ insertId } = await run('INSERT INTO messages (sender_id, receiver_id, content, media_url) VALUES (?, ?, ?, ?)', [senderId, receiverId, content, mediaUrl]));
    }
    const newMessage = await get(`
      SELECT m.*, s.name as sender_name, s.avatar as sender_avatar
      FROM messages m JOIN users s ON m.sender_id = s.id WHERE m.id = ?
    `, [insertId]);
    res.status(201).json(newMessage);
  } catch (error) {
    res.status(500).json({ message: 'Failed to send message' });
  }
};

export const getContacts = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const userRole = (req as any).user.role;
    let contacts;
    if (userRole === 'coach') {
      // Coaches see their athletes (users who booked them)
      contacts = await query(`
        SELECT DISTINCT u.id, u.name, u.avatar, u.role, u.is_premium
        FROM users u
        INNER JOIN coaching_bookings cb ON cb.user_id = u.id
        WHERE cb.coach_id = ? AND u.id != ?
        ORDER BY u.name ASC
      `, [userId, userId]);
      // If no booked athletes yet, fall back to all non-coach users
      if (!contacts || (contacts as any[]).length === 0) {
        contacts = await query("SELECT id, name, avatar, role, is_premium FROM users WHERE id != ? AND role != 'coach' ORDER BY name ASC", [userId]);
      }
    } else {
      // Athletes see coaches they've booked, plus all coaches
      contacts = await query("SELECT id, name, avatar, role, is_premium FROM users WHERE id != ? ORDER BY role = 'coach' DESC, name ASC", [userId]);
    }
    res.json({ users: contacts });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch contacts' });
  }
};

export const sendMediaMessage = sendMessage;
