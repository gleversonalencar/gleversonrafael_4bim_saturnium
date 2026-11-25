const express = require('express');
const router = express.Router();
const profileController = require('../controllers/profileController');
const { requireAuth } = require('../middleware/authentication');

router.get('/:planetname', requireAuth, profileController.getProfile);

module.exports = router;
