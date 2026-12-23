import { Router } from 'express';
import { institutionController } from './institution.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRoles } from '../../middleware/rbac.middleware';

const router = Router();

router.get('/plans', institutionController.getPlansHandler);
router.get('/current', institutionController.getCurrentHandler);
router.post('/register', institutionController.registerHandler);

router.get('/billing', authenticate, requireRoles('ADMIN'), institutionController.getBillingHandler);
router.put('/branding', authenticate, requireRoles('ADMIN'), institutionController.updateBrandingHandler);
router.post('/subscribe', authenticate, requireRoles('ADMIN'), institutionController.subscribePlanHandler);
router.post('/khalti/initiate', authenticate, requireRoles('ADMIN'), institutionController.initiateKhaltiHandler);
router.post('/khalti/verify', authenticate, requireRoles('ADMIN'), institutionController.verifyKhaltiHandler);
router.get('/invoices/:paymentId/pdf', authenticate, requireRoles('ADMIN'), institutionController.downloadInvoicePdfHandler);

export default router;
