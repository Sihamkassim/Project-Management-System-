import { Request, Response, NextFunction } from 'express';
import { query } from '../config/db';

export const getTasks = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { projectId } = req.params;
    
    // Ensure the project belongs to the user
    const projectCheck = await query('SELECT id FROM projects WHERE id = $1 AND user_id = $2', [projectId, req.user?.id]);
    if (projectCheck.rows.length === 0) {
      return res.status(403).json({ success: false, error: 'Not authorized to access tasks for this project' });
    }

    const tasks = await query('SELECT * FROM tasks WHERE project_id = $1 ORDER BY position ASC', [projectId]);
    res.status(200).json({ success: true, count: tasks.rows.length, data: tasks.rows });
  } catch (error) {
    next(error);
  }
};

export const createTask = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { title, description, status, priority, project_id } = req.body;

    // Ensure the project belongs to the user
    const projectCheck = await query('SELECT id FROM projects WHERE id = $1 AND user_id = $2', [project_id, req.user?.id]);
    if (projectCheck.rows.length === 0) {
      return res.status(403).json({ success: false, error: 'Not authorized to create tasks for this project' });
    }

    // Get max position
    const posResult = await query('SELECT COALESCE(MAX(position), 0) as max_pos FROM tasks WHERE project_id = $1', [project_id]);
    const nextPosition = posResult.rows[0].max_pos + 1;

    const result = await query(
      `INSERT INTO tasks (project_id, title, description, status, priority, position) 
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [project_id, title, description, status || 'todo', priority || 'medium', nextPosition]
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

export const updateTask = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { title, description, status, priority, position } = req.body;
    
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
