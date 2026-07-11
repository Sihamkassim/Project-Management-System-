import { body } from 'express-validator';

export const projectValidator = [
  body('name').notEmpty().withMessage('Project name is required').isLength({ max: 255 }).withMessage('Project name is too long'),
  body('description').optional().isString(),
  body('status').optional().isIn(['active', 'archived']).withMessage('Status must be active or archived'),
  body('color').optional().isString(),
  body('is_favorite').optional().isBoolean(),
];
