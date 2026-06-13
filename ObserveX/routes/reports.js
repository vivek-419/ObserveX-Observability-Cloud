const express = require('express');
const { showReports } = require('../controllers/reportController');
const { requireAuth } = require('../middleware/authMiddleware');
const { canViewReports } = require('../middleware/roleMiddleware');

const router = express.Router();
router.get('/', requireAuth, canViewReports, showReports);

module.exports = router;
