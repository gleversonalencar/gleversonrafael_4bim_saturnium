const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { requirePermission } = require('../middleware/authentication');

router.use(requirePermission('canManagePlanets'));

// CRUD de Administradores

router.get('/abrirCrudAdmin', adminController.abrirCrudAdmin);
router.get('/', adminController.listarAdmins);
router.post('/', adminController.criarAdmin);
router.get('/:planetname', adminController.obterAdmin);
router.put('/:planetname', adminController.atualizarAdmin);
router.delete('/:planetname', adminController.deletarAdmin);

module.exports = router;
