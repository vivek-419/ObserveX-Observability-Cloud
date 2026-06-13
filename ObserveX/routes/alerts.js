const express = require('express');
const controller = require('../controllers/alertController');
const { requireAuth } = require('../middleware/authMiddleware');
const { canManageAlerts } = require('../middleware/roleMiddleware');

const router = express.Router();
router.use(requireAuth, canManageAlerts);
router.get('/', controller.listAlerts);
router.get('/add', controller.showAddForm);
router.post('/add', controller.createAlert);
router.get('/:id/edit', controller.showEditForm);
router.post('/:id/status', controller.updateStatus);
router.post('/:id/acknowledge', controller.acknowledgeAlert);
router.post('/:id/resolve', controller.resolveAlert);

module.exports = router;
