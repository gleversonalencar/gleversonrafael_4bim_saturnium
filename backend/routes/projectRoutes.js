const express = require('express');
const multer = require('multer');
const router = express.Router();
const projects = require('../controllers/projectController');
const { requireAuth, requirePermission } = require('../middleware/authentication');

const images = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 2 },
    fileFilter: (req, file, callback) => callback(null, file.mimetype.startsWith('image/'))
}).fields([{ name: 'icon', maxCount: 1 }, { name: 'cover', maxCount: 1 }]);

router.get('/', requireAuth, projects.list);
router.get('/mine', requireAuth, projects.mine);
router.get('/admin/all', requirePermission('canManageProjects'), projects.adminList);
router.get('/admin/planets/:planetname/galaxies', requirePermission('canManageProjects'), projects.adminGalaxyOptions);
router.post('/admin/all', requirePermission('canManageProjects'), images, projects.adminCreate);
router.put('/admin/:id', requirePermission('canManageProjects'), images, projects.adminUpdate);
router.delete('/admin/:id', requirePermission('canManageProjects'), projects.adminDelete);
router.post('/', requireAuth, images, projects.create);
router.put('/:id/follow', requireAuth, projects.follow);
router.get('/:id', requireAuth, projects.get);
router.put('/:id', requireAuth, images, projects.update);
router.delete('/:id', requireAuth, projects.remove);
router.post('/:id/membership', requireAuth, projects.membership);

module.exports = router;
