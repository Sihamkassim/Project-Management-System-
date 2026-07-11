import { Router } from 'express';
import { searchUsers } from '../controllers/user.controller';
import { protect } from '../middleware/auth';

const router = Router();

router.use(protect);

/**
 * @swagger
 * /users/search:
 *   get:
 *     summary: Search users by email or name
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *         description: The search term (email, name, or username)
 *     responses:
 *       200:
 *         description: List of matching users
 */
router.get('/search', searchUsers);

export default router;
