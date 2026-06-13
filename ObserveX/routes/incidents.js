const express = require('express');
const controller = require('../controllers/incidentController');
const { requireAuth } = require('../middleware/authMiddleware');
const { canManageIncidents } = require('../middleware/roleMiddleware');

const router = express.Router();
router.use(requireAuth, canManageIncidents);
router.get('/', controller.listIncidents);
router.get('/add', controller.showAddForm);
router.post('/add', controller.createIncident);
router.get('/:id/edit', controller.showEditForm);
router.post('/:id/edit', controller.updateIncident);
router.post('/:id/close', controller.closeIncident);

module.exports = router;
