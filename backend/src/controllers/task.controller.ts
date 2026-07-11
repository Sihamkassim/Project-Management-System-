import { Request, Response, NextFunction } from 'express';
import { query } from '../config/db';

export const getTasks = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const projectId = req.params.projectId;

    const check = await query(
      `SELECT p.id FROM projects p 
       LEFT JOIN project_members pm ON p.id = pm.project_id 
       WHERE p.id = $1 AND (p.user_id = $2 OR (pm.user_id = $2 AND pm.status = 'accepted'))`,
      [projectId, userId]
    );

    if (check.rows.length === 0) {
      return res.status(403).json({ success: false, error: 'Unauthorized access to project tasks' });
    }

    const result = await query(
      `SELECT t.*, u.full_name as assignee_name, u.username as assignee_username
       FROM tasks t
       LEFT JOIN users u ON t.assignee_id = u.id
       WHERE t.project_id = $1 ORDER BY t.position ASC`, 
      [projectId]
    );
    res.status(200).json({ success: true, count: result.rows.length, data: result.rows });
  } catch (error) {
    next(error);
  }
};

export const createTask = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const { title, description, status, priority, project_id, assignee_id } = req.body;

    const check = await query(
      `SELECT p.id FROM projects p 
       LEFT JOIN project_members pm ON p.id = pm.project_id 
       WHERE p.id = $1 AND (p.user_id = $2 OR (pm.user_id = $2 AND pm.status = 'accepted'))`,
      [project_id, userId]
    );

    if (check.rows.length === 0) {
      return res.status(403).json({ success: false, error: 'Unauthorized to add tasks to this project' });
    }

    // Get max position
    const posResult = await query('SELECT COALESCE(MAX(position), 0) as max_pos FROM tasks WHERE project_id = $1', [project_id]);
    const nextPosition = posResult.rows[0].max_pos + 1;

    const result = await query(
      `INSERT INTO tasks (project_id, title, description, status, priority, position, assignee_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [project_id, title, description, status || 'todo', priority || 'medium', nextPosition, assignee_id]
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

export const updateTask = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { title, description, status, priority, position, assignee_id } = req.body;
    const userId = req.user?.id;

    // Verify user has access to task's project
    const accessCheck = await query(
      `SELECT t.id FROM tasks t
       JOIN projects p ON t.project_id = p.id
       LEFT JOIN project_members pm ON p.id = pm.project_id
       WHERE t.id = $1 AND (p.user_id = $2 OR (pm.user_id = $2 AND pm.status = 'accepted'))`,
      [id, userId]
    );

    if (accessCheck.rows.length === 0) {
      return res.status(403).json({ success: false, error: 'Not authorized to update this task' });
    }

    const updates = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (title !== undefined) {
      updates.push(`title = $${paramIndex++}`);
      params.push(title);
    }
    if (description !== undefined) {
      updates.push(`description = $${paramIndex++}`);
      params.push(description);
    }
    if (status !== undefined) {
      updates.push(`status = $${paramIndex++}`);
      params.push(status);
    }
    if (priority !== undefined) {
      updates.push(`priority = $${paramIndex++}`);
      params.push(priority);
    }
    if (position !== undefined) {
      updates.push(`position = $${paramIndex++}`);
      params.push(position);
    }
    if (assignee_id !== undefined) {
      updates.push(`assignee_id = $${paramIndex++}`);
      params.push(assignee_id);
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, error: 'No fields to update' });
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    params.push(id);

    const result = await query(
      `UPDATE tasks SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      params
    );

    res.status(200).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

export const deleteTask = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    
    // Ensure task exists and belongs to a project the user owns
    const taskCheck = await query(
      `SELECT t.id FROM tasks t 
       JOIN projects p ON t.project_id = p.id 
       WHERE t.id = $1 AND p.user_id = $2`,
      [id, req.user?.id]
    );

    if (taskCheck.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Task not found or unauthorized' });
    }

    await query('DELETE FROM tasks WHERE id = $1', [id]);

    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    next(error);
  }
};
