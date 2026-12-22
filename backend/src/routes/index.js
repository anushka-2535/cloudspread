const express = require('express');
const multer = require('multer');
const authController = require('../controllers/authController');
const core = require('../controllers/coreController');
const requests = require('../controllers/requestController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => file.mimetype === 'text/csv' || file.originalname.toLowerCase().endsWith('.csv')
    ? cb(null, true) : cb(new Error('Only CSV files are allowed'))
});

router.post('/auth/login', authController.login);
router.get('/auth/me', authenticate, authController.me);
router.put('/auth/profile', authenticate, core.updateProfile);

router.get('/requests', authenticate, requests.listRequests);
router.post('/requests', authenticate, authorize('Developer'), requests.createRequest);
router.put('/requests/:id/review', authenticate, authorize('Admin'), requests.reviewRequest);

router.get('/services', authenticate, core.getServices);
router.post('/services', authenticate, authorize('Admin'), core.createService);
router.put('/services/:id', authenticate, authorize('Admin'), core.updateService);

router.get('/expenses', authenticate, core.getExpenses);
router.post('/expenses', authenticate, core.createExpense);
router.put('/expenses/:id', authenticate, core.updateExpense);
router.delete('/expenses/:id', authenticate, authorize('Admin'), core.deleteExpense);

router.post('/import/preview', authenticate, authorize('Admin'), upload.single('file'), core.previewImport);
router.post('/import/confirm', authenticate, authorize('Admin'), core.confirmImport);

router.get('/budgets', authenticate, authorize('Admin'), core.getBudgets);
router.post('/budgets', authenticate, authorize('Admin'), core.upsertBudget);
router.put('/budgets/:id', authenticate, authorize('Admin'), core.upsertBudget);
router.get('/alerts', authenticate, core.getAlerts);
router.put('/alerts/:id', authenticate, authorize('Admin'), core.updateAlert);
router.get('/reports', authenticate, core.getReports);
router.get('/dashboard', authenticate, core.getDashboard);

router.get('/users', authenticate, authorize('Admin'), core.getUsers);
router.post('/users', authenticate, authorize('Admin'), core.createUser);
router.put('/users/:id', authenticate, authorize('Admin'), core.updateUser);

module.exports = router;
