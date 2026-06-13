const express = require('express');
const controller = require('../controllers/serverController');
const { requireAuth } = require('../middleware/authMiddleware');
const { canManageServers } = require('../middleware/roleMiddleware');

const router = express.Router();
router.use(requireAuth, canManageServers);
router.get('/', controller.listServers);
router.get('/add', controller.showAddForm);
router.post('/add', controller.createServer);
router.get('/:id/edit', controller.showEditForm);
router.post('/:id/edit', controller.updateServer);
router.post('/:id/delete', controller.deleteServer);

module.exports = router;
