import { Request, Response, NextFunction } from 'express';
import { query } from '../config/db';

export const getProjects = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const { status, page = 1, limit = 10 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let sql = `
      SELECT p.*, 
        (SELECT COUNT(*) FROM project_members pm2 WHERE pm2.project_id = p.id AND pm2.status = 'accepted') as member_count
      FROM projects p 
      LEFT JOIN project_members pm ON p.id = pm.project_id
      WHERE (p.user_id = $1 OR (pm.user_id = $1 AND pm.status = 'accepted'))
    `;
    const params: any[] = [userId];

    if (status) {
      sql += ' AND status = $2';
      params.push(status);
    }

    sql += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(Number(limit), offset);

    const result = await query(sql, params);
    
    res.status(200).json({ success: true, count: result.rows.length, data: result.rows });
  } catch (error) {
    next(error);
  }
};

export const getProjectById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const projectId = req.params.id;

    const result = await query(
      `SELECT p.* FROM projects p 
       LEFT JOIN project_members pm ON p.id = pm.project_id 
       WHERE p.id = $1 AND (p.user_id = $2 OR (pm.user_id = $2 AND pm.status = 'accepted'))`,
      [projectId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    res.status(200).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

export const createProject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const { name, description, status, color, is_favorite } = req.body;

    const result = await query(
      `INSERT INTO projects (user_id, name, description, status, color, is_favorite) 
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [userId, name, description, status || 'active', color, is_favorite || false]
    );

    // Log activity
    await query(
      'INSERT INTO activity_logs (user_id, action, entity_type, entity_id) VALUES ($1, $2, $3, $4)',
      [userId, 'create', 'project', result.rows[0].id]
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

export const updateProject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const projectId = req.params.id;
    const { name, description, status, color, is_favorite } = req.body;

    const projectCheck = await query('SELECT id FROM projects WHERE id = $1 AND user_id = $2', [projectId, userId]);
    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    const updates = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (name !== undefined) {
      updates.push(`name = $${paramIndex++}`);
      params.push(name);
    }
    if (description !== undefined) {
      updates.push(`description = $${paramIndex++}`);
      params.push(description);
    }
    if (status !== undefined) {
      updates.push(`status = $${paramIndex++}`);
      params.push(status);
    }
    if (color !== undefined) {
      updates.push(`color = $${paramIndex++}`);
      params.push(color);
    }
    if (is_favorite !== undefined) {
      updates.push(`is_favorite = $${paramIndex++}`);
      params.push(is_favorite);
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, error: 'No fields to update' });
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    params.push(projectId);
    params.push(userId);

    const result = await query(
      `UPDATE projects SET ${updates.join(', ')} WHERE id = $${paramIndex} AND user_id = $${paramIndex + 1} RETURNING *`,
      params
    );

    res.status(200).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

export const deleteProject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const projectId = req.params.id;

    const projectCheck = await query('SELECT id FROM projects WHERE id = $1 AND user_id = $2', [projectId, userId]);
    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    await query('DELETE FROM projects WHERE id = $1', [projectId]);
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    next(error);
  }
};

export const inviteMember = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const projectId = req.params.id;
    const { email } = req.body;

    const projectCheck = await query('SELECT id FROM projects WHERE id = $1 AND user_id = $2', [projectId, userId]);
    if (projectCheck.rows.length === 0) {
      return res.status(403).json({ success: false, error: 'Only the project owner can invite members' });
    }

    const userCheck = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (userCheck.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'User with this email not found' });
    }
    const targetUserId = userCheck.rows[0].id;

    if (targetUserId === userId) {
      return res.status(400).json({ success: false, error: 'Cannot invite yourself' });
    }

    const memberCheck = await query('SELECT id FROM project_members WHERE project_id = $1 AND user_id = $2', [projectId, targetUserId]);
    if (memberCheck.rows.length > 0) {
      return res.status(400).json({ success: false, error: 'User is already a member or has a pending invite' });
    }

    await query(
      'INSERT INTO project_members (project_id, user_id) VALUES ($1, $2)',
      [projectId, targetUserId]
    );

    res.status(200).json({ success: true, message: 'Invitation sent' });
  } catch (error) {
    next(error);
  }
};

export const handleInvitation = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const projectId = req.params.id;
    const { action } = req.body; 

    if (action === 'accept') {
      await query(
        "UPDATE project_members SET status = 'accepted' WHERE project_id = $1 AND user_id = $2 AND status = 'pending'",
        [projectId, userId]
      );
    } else if (action === 'decline') {
      await query(
        "DELETE FROM project_members WHERE project_id = $1 AND user_id = $2 AND status = 'pending'",
        [projectId, userId]
      );
    } else {
      return res.status(400).json({ success: false, error: "Action must be 'accept' or 'decline'" });
    }

    res.status(200).json({ success: true, message: `Invitation ${action}ed` });
  } catch (error) {
    next(error);
  }
};

export const getInvitations = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const result = await query(
      `SELECT pm.*, p.name as project_name, u.full_name as owner_name, u.email as owner_email
       FROM project_members pm
       JOIN projects p ON pm.project_id = p.id
       JOIN users u ON p.user_id = u.id
       WHERE pm.user_id = $1 AND pm.status = 'pending'`,
      [userId]
    );

    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
};

export const getProjectMembers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const projectId = req.params.id;

    const check = await query(
      `SELECT p.id FROM projects p 
       LEFT JOIN project_members pm ON p.id = pm.project_id 
       WHERE p.id = $1 AND (p.user_id = $2 OR (pm.user_id = $2 AND pm.status = 'accepted'))`,
      [projectId, userId]
    );

    if (check.rows.length === 0) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }

    const members = await query(
      `SELECT u.id, u.username, u.full_name, u.email, pm.role, pm.status 
       FROM project_members pm
       JOIN users u ON pm.user_id = u.id
       WHERE pm.project_id = $1
       UNION
       SELECT u.id, u.username, u.full_name, u.email, 'owner' as role, 'accepted' as status
       FROM projects p
       JOIN users u ON p.user_id = u.id
       WHERE p.id = $1`,
      [projectId]
    );

    res.status(200).json({ success: true, data: members.rows });
  } catch (error) {
    next(error);
  }
};
