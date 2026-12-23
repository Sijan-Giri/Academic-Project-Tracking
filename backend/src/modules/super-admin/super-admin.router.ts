import { Router, Response, NextFunction } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { ForbiddenError } from '../../shared/errors';
import { AuthRequest } from '../../shared/types';
import { superAdminController } from './super-admin.controller';

const requireSuperAdmin = (req: AuthRequest, _res: Response, next: NextFunction) => {
  if (!req.user || (req.user.role as string) !== 'SUPER_ADMIN') {
    throw new ForbiddenError('Super Admin access required');
  }
  next();
};

const router = Router();

router.use(authenticate, requireSuperAdmin);

router.get('/overview', superAdminController.getOverview);
router.patch('/institutions/:id/status', superAdminController.updateStatus);
router.patch('/institutions/:id/plan', superAdminController.updatePlan);
router.post('/institutions/:id/extend-trial', superAdminController.extendTrial);

export default router;
