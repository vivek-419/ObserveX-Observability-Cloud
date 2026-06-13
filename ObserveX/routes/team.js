const express = require('express');
const controller = require('../controllers/teamController');
const { requireAuth } = require('../middleware/authMiddleware');
const { isAdmin } = require('../middleware/roleMiddleware');

const router = express.Router();
router.use(requireAuth, isAdmin);
router.get('/', controller.listUsers);
router.get('/add', controller.showAddForm);
router.post('/add', controller.createUser);
router.post('/:id/role', controller.changeRole);
router.post('/:id/delete', controller.deleteUser);

module.exports = router;
