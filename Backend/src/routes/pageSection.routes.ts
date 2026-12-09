import { Router } from 'express';
import * as Controller from '../controllers/pageSection.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { Role } from '../types/auth.types';

const router = Router();

router.get('/', Controller.getSections);
router.put('/:key',    authenticate, authorize(Role.ADMIN, Role.MODERATOR), Controller.updateSection);
router.delete('/:key', authenticate, authorize(Role.ADMIN, Role.MODERATOR), Controller.removeSection);

export default router;