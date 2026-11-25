const express = require('express');
const router = express.Router();
const multer = require('multer');
const planetController = require('../controllers/planetController');
const { requirePermission } = require('../middleware/authentication');
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, callback) => callback(null, file.mimetype.startsWith('image/'))
});

router.use(requirePermission('canManagePlanets'));

// CRUD de Contas (Planet)
router.get('/abrirCrudPlanet', planetController.abrirCrudPlanet);
router.get('/', planetController.listarPlanets);
router.post('/', planetController.criarPlanet);
router.post('/:planetname/icon', upload.single('icon'), planetController.uploadPlanetIcon);
router.get('/:planetname', planetController.obterPlanet);
router.put('/:planetname', planetController.atualizarPlanet);
router.delete('/:planetname', planetController.deletarPlanet);

module.exports = router;
