const express = require('express');
const multer = require('multer');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireAuth } = require('../middleware/authentication');

const iconUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, callback) => callback(null, file.mimetype.startsWith('image/'))
});

router.post('/login', authController.login);
router.post('/signup', authController.signup);
router.get('/me', authController.currentUser);
router.put('/me', requireAuth, authController.updateCurrentUser);
router.post('/me/icon', requireAuth, iconUpload.single('icon'), authController.uploadCurrentUserIcon);
router.post('/logout', authController.logout);

module.exports = router;
