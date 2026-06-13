const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { requireAuth } = require('../middleware/authMiddleware');
const { canViewDashboard } = require('../middleware/roleMiddleware');

const router = express.Router();

// All dashboard pages require an authenticated ObserveX role.
router.get('/', requireAuth, canViewDashboard, dashboardController.showDashboard);

module.exports = router;
