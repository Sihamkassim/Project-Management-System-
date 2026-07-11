import { Request, Response, NextFunction } from 'express';
import { query } from '../config/db';

export const searchUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const q = req.query.q as string;
    if (!q || q.trim().length === 0) {
      return res.status(200).json({ success: true, data: [] });
    }

    const searchTerm = `%${q.trim()}%`;
    const result = await query(
      `SELECT id, username, email, full_name 
       FROM users 
       WHERE email ILIKE $1 OR full_name ILIKE $1 OR username ILIKE $1
       LIMIT 10`,
      [searchTerm]
    );

    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
};
