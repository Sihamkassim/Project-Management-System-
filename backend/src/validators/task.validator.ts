import { body } from 'express-validator';

export const taskValidator = [
  body('title').notEmpty().withMessage('Task title is required').isLength({ max: 255 }).withMessage('Task title is too long'),
  body('description').optional().isString(),
  body('status').optional().isIn(['todo', 'in_progress', 'completed']).withMessage('Invalid status'),
  body('priority').optional().isIn(['low', 'medium', 'high']).withMessage('Invalid priority'),
  body('project_id').isUUID().withMessage('Valid project ID is required'),
];
