const express = require('express');
const { showSettings } = require('../controllers/settingsController');
const { requireAuth } = require('../middleware/authMiddleware');
const { isAdmin } = require('../middleware/roleMiddleware');

const router = express.Router();
router.get('/', requireAuth, isAdmin, showSettings);

module.exports = router;
