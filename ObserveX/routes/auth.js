const express = require('express');
const authController = require('../controllers/authController');

const router = express.Router();

// Public authentication endpoints.
router.get('/login', authController.renderLogin);
router.post('/login', authController.login);
router.get('/logout', authController.logout);

module.exports = router;
