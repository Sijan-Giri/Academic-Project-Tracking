import { Router } from 'express';
import multer from 'multer';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRoles } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validate';
import * as userController from './user.controller';
import { createUserSchema, updateUserSchema } from './user.schema';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.use(authenticate);

router.put('/profile', userController.updateProfile);

router.get('/', requireRoles('ADMIN', 'COORDINATOR'), userController.getUsers);
router.post('/', requireRoles('ADMIN'), validate(createUserSchema), userController.createUser);
router.post('/bulk-import/students', requireRoles('ADMIN', 'COORDINATOR'), upload.single('file'), userController.bulkImportStudents);
router.post('/bulk-import/faculty', requireRoles('ADMIN'), upload.single('file'), userController.bulkImportFaculty);
router.get('/:id', userController.getUserById);
router.put('/:id', requireRoles('ADMIN'), validate(updateUserSchema), userController.updateUser);
router.delete('/:id', requireRoles('ADMIN'), userController.deleteUser);
router.patch('/:id/activate', requireRoles('ADMIN'), userController.activateUser);
router.post('/:id/activate', requireRoles('ADMIN'), userController.activateUser);
router.patch('/:id/deactivate', requireRoles('ADMIN'), userController.deactivateUser);
router.post('/:id/deactivate', requireRoles('ADMIN'), userController.deactivateUser);
router.get('/:id/activity', requireRoles('ADMIN'), userController.getUserActivity);

export default router;
