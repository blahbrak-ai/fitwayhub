import { Request, Response } from 'express';
import { query, get, run } from '../config/database';

export const getPosts = async (req: Request, res: Response) => {
  try {
    const tag = (req.query.tag as string) || null;
    let posts;
    if (tag) {
      const like = `%#${tag}%`;
      posts = await query(`SELECT p.*, u.name as user_name, u.avatar as user_avatar, u.role as user_role FROM posts p JOIN users u ON p.user_id = u.id WHERE p.hashtags LIKE ? OR p.content LIKE ? ORDER BY p.created_at DESC LIMIT 50`, [like, like]);
    } else {
      posts = await query(`SELECT p.*, u.name as user_name, u.avatar as user_avatar, u.role as user_role FROM posts p JOIN users u ON p.user_id = u.id ORDER BY p.created_at DESC LIMIT 50`);
    }
    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch posts' });
  }
};

export const createPost = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { content, hashtags } = req.body;
    const files = (req as any).files as Express.Multer.File[] | undefined;
    const mediaUrl = files && files.length > 0 ? `/uploads/${files[0].filename}` : null;
    if (!content && !mediaUrl) return res.status(400).json({ message: 'Content or media is required' });
    const { insertId } = await run('INSERT INTO posts (user_id, content, media_url, hashtags) VALUES (?, ?, ?, ?)', [userId, content, mediaUrl, hashtags]);
    const newPost = await get(`SELECT p.*, u.name as user_name, u.avatar as user_avatar, u.role as user_role FROM posts p JOIN users u ON p.user_id = u.id WHERE p.id = ?`, [insertId]);
    res.status(201).json(newPost);
  } catch (error) {
    res.status(500).json({ message: 'Failed to create post' });
  }
};

export const getChallenges = async (req: Request, res: Response) => {
  try {
    const challenges = await query(`SELECT c.*, u.name as creator_name, u.avatar as creator_avatar, (SELECT COUNT(*) FROM challenge_participants WHERE challenge_id = c.id) as participant_count FROM challenges c JOIN users u ON c.creator_id = u.id ORDER BY c.created_at DESC`);
    res.json(challenges);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch challenges' });
  }
};

export const createChallenge = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { title, description, startDate, endDate } = req.body;
    const imgFiles = (req as any).files as Express.Multer.File[] | undefined;
    const imageUrl = imgFiles && imgFiles.length > 0 ? `/uploads/${imgFiles[0].filename}` : null;
    if (!title) return res.status(400).json({ message: 'Title is required' });
    const { insertId } = await run('INSERT INTO challenges (creator_id, title, description, start_date, end_date, image_url) VALUES (?, ?, ?, ?, ?, ?)', [userId, title, description, startDate, endDate, imageUrl]);
    await run('INSERT INTO challenge_participants (challenge_id, user_id) VALUES (?, ?)', [insertId, userId]);
    const newChallenge = await get(`SELECT c.*, u.name as creator_name, u.avatar as creator_avatar, (SELECT COUNT(*) FROM challenge_participants WHERE challenge_id = c.id) as participant_count FROM challenges c JOIN users u ON c.creator_id = u.id WHERE c.id = ?`, [insertId]);
    res.status(201).json(newChallenge);
  } catch (error) {
    res.status(500).json({ message: 'Failed to create challenge' });
  }
};

export const joinChallenge = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const challengeId = req.params.id;
    await run('INSERT IGNORE INTO challenge_participants (challenge_id, user_id) VALUES (?, ?)', [challengeId, userId]);
    res.json({ message: 'Joined challenge successfully' });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to join challenge' });
  }
};

export const inviteToChallenge = async (_req: Request, res: Response) => {
  res.json({ message: 'Invitation sent successfully' });
};

export const likePost = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const postId = req.params.id;
    await run('INSERT IGNORE INTO post_likes (post_id, user_id) VALUES (?, ?)', [postId, userId]);
    const countRow: any = await get('SELECT COUNT(*) as count FROM post_likes WHERE post_id = ?', [postId]);
    const count = countRow?.count || 0;
    await run('UPDATE posts SET likes = ? WHERE id = ?', [count, postId]);
    res.json({ likes: count });
  } catch (error) {
    res.status(500).json({ message: 'Failed to like post' });
  }
};

export const unlikePost = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const postId = req.params.id;
    await run('DELETE FROM post_likes WHERE post_id = ? AND user_id = ?', [postId, userId]);
    const countRow: any = await get('SELECT COUNT(*) as count FROM post_likes WHERE post_id = ?', [postId]);
    const count = countRow?.count || 0;
    await run('UPDATE posts SET likes = ? WHERE id = ?', [count, postId]);
    res.json({ likes: count });
  } catch (error) {
    res.status(500).json({ message: 'Failed to unlike post' });
  }
};

export const getPostComments = async (req: Request, res: Response) => {
  try {
    const postId = req.params.id;
    const comments = await query(`SELECT pc.*, u.name as user_name, u.avatar as user_avatar FROM post_comments pc JOIN users u ON pc.user_id = u.id WHERE pc.post_id = ? ORDER BY pc.created_at DESC`, [postId]);
    res.json(comments);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch comments' });
  }
};

export const addComment = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const postId = req.params.id;
    const { content } = req.body;
    if (!content.trim()) return res.status(400).json({ message: 'Comment content is required' });
    const { insertId } = await run('INSERT INTO post_comments (post_id, user_id, content) VALUES (?, ?, ?)', [postId, userId, content]);
    const newComment = await get(`SELECT pc.*, u.name as user_name, u.avatar as user_avatar FROM post_comments pc JOIN users u ON pc.user_id = u.id WHERE pc.id = ?`, [insertId]);
    res.status(201).json(newComment);
  } catch (error) {
    res.status(500).json({ message: 'Failed to add comment' });
  }
};

export const followUser = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const targetUserId = req.params.id;
    if (userId === parseInt(targetUserId)) return res.status(400).json({ message: 'Cannot follow yourself' });
    await run('INSERT IGNORE INTO user_follows (follower_id, following_id) VALUES (?, ?)', [userId, targetUserId]);
    res.json({ message: 'Followed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to follow user' });
  }
};

export const unfollowUser = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const targetUserId = req.params.id;
    await run('DELETE FROM user_follows WHERE follower_id = ? AND following_id = ?', [userId, targetUserId]);
    res.json({ message: 'Unfollowed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to unfollow user' });
  }
};

export const requestChat = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const targetUserId = req.params.id;
    if (userId === parseInt(targetUserId)) return res.status(400).json({ message: 'Cannot chat with yourself' });
    await run('INSERT IGNORE INTO chat_requests (sender_id, receiver_id) VALUES (?, ?)', [userId, targetUserId]);
    res.json({ message: 'Chat request sent' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to send chat request' });
  }
};

export const acceptChatRequest = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const requestId = req.params.id;
    await run('UPDATE chat_requests SET status = ? WHERE id = ? AND receiver_id = ?', ['accepted', requestId, userId]);
    res.json({ message: 'Chat request accepted' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to accept chat request' });
  }
};

export const getChatRequests = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const requests = await query(`SELECT cr.*, u.name as sender_name, u.avatar as sender_avatar FROM chat_requests cr JOIN users u ON cr.sender_id = u.id WHERE cr.receiver_id = ? AND cr.status = 'pending' ORDER BY cr.created_at DESC`, [userId]);
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch chat requests' });
  }
};

export const getMessages = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { with: otherUserId, challenge: challengeId } = req.query;
    let messages;
    if (challengeId) {
      messages = await query(`SELECT m.*, u.name as sender_name, u.avatar as sender_avatar FROM messages m JOIN users u ON m.sender_id = u.id WHERE m.challenge_id = ? ORDER BY m.created_at ASC`, [challengeId]);
    } else if (otherUserId) {
      messages = await query(`SELECT m.*, u.name as sender_name, u.avatar as sender_avatar FROM messages m JOIN users u ON m.sender_id = u.id WHERE ((m.sender_id = ? AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = ?)) AND m.challenge_id IS NULL ORDER BY m.created_at ASC`, [userId, otherUserId, otherUserId, userId]);
    } else {
      return res.status(400).json({ message: 'Must specify either user or challenge' });
    }
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch messages' });
  }
};

export const sendMessage = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { content, receiverId, challengeId, mediaUrl } = req.body;
    if (!content && !mediaUrl) return res.status(400).json({ message: 'Message content or media is required' });
    if (challengeId) {
      await run('INSERT INTO messages (sender_id, challenge_id, content, media_url) VALUES (?, ?, ?, ?)', [userId, challengeId, content, mediaUrl]);
    } else if (receiverId) {
      const chatCheck = await get(`SELECT id FROM chat_requests WHERE ((sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)) AND status = 'accepted'`, [userId, receiverId, receiverId, userId]);
      if (!chatCheck) return res.status(403).json({ message: 'Chat not accepted' });
      await run('INSERT INTO messages (sender_id, receiver_id, content, media_url) VALUES (?, ?, ?, ?)', [userId, receiverId, content, mediaUrl]);
    } else {
      return res.status(400).json({ message: 'Must specify receiver or challenge' });
    }
    res.status(201).json({ message: 'Message sent' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to send message' });
  }
};

export const getUserProfile = async (req: Request, res: Response) => {
  try {
    const userId = req.params.id;
    const currentUserId = (req as any).user.id;
    const user: any = await get('SELECT id, name, avatar, role, points, steps, height, weight FROM users WHERE id = ?', [userId]);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const followRow = await get('SELECT id FROM user_follows WHERE follower_id = ? AND following_id = ?', [currentUserId, userId]);
    const chatRequest: any = await get(`SELECT * FROM chat_requests WHERE ((sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?))`, [currentUserId, userId, userId, currentUserId]);
    res.json({ ...user, isFollowing: !!followRow, chatStatus: chatRequest ? chatRequest.status : null });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch user profile' });
  }
};
