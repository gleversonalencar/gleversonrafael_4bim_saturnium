const { query } = require('../database');
const path = require('path');

exports.abrirCrudAdmin = (req, res) => {
    if (req.user && req.user.canManagePlanets) {
        res.sendFile(path.join(__dirname, '../../frontend/admin/admin.html'));
    } else {
        res.redirect('/login');
    }
};

exports.listarAdmins = async (req, res) => {
    try {
        const result = await query(
            'SELECT adm.admin_id, acc.planet_name, acc.planet_email, adm.admin_canmanageplanets, adm.admin_canmanagediscoveries, adm.admin_canmanageprojects, adm.admin_canmanagegalaxies ' +
            'FROM app_admin adm, planet acc WHERE adm.admin_id = acc.unique_planetname ORDER BY adm.admin_id'
        );
        res.json({ sucesso: true, admins: result.rows });
    } catch (error) {
        console.error('Erro ao listar administradores:', error);
        res.status(500).json({ sucesso: false, mensagem: 'Erro interno do servidor' });
    }
};

exports.criarAdmin = async (req, res) => {
    try {
        const { admin_id, admin_canManagePlanets, admin_canManageDiscoveries, admin_canManageProjects, admin_canManageGalaxies } = req.body;

        if (!admin_id) {
            return res.status(400).json({
                sucesso: false,
                mensagem: 'O ID do administrador (planetname) é obrigatório'
            });
        }

        const result = await query(
            'INSERT INTO app_admin (admin_id, admin_canmanageplanets, admin_canmanagediscoveries, admin_canmanageprojects, admin_canmanagegalaxies) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [admin_id, admin_canManagePlanets || false, admin_canManageDiscoveries || false, admin_canManageProjects || false, admin_canManageGalaxies || false]
        );

        res.status(201).json({ sucesso: true, admin: result.rows[0] });
    } catch (error) {
        console.error('Erro ao criar administrador:', error);

        if (error.code === '23502') {
            return res.status(400).json({
                sucesso: false,
                mensagem: 'Dados obrigatórios não fornecidos'
            });
        }

        res.status(500).json({ sucesso: false, mensagem: 'Erro interno do servidor' });
    }
};

exports.obterAdmin = async (req, res) => {
    try {
        const planetname = req.params.planetname;

        if (!planetname) {
            return res.status(400).json({ sucesso: false, mensagem: 'Planet name é obrigatório' });
        }

        const result = await query(
            'SELECT * FROM app_admin WHERE admin_id = $1',
            [planetname]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ sucesso: false, mensagem: 'Administrador não encontrado' });
        }

        res.json({ sucesso: true, admin: result.rows[0] });
    } catch (error) {
        console.error('Erro ao obter administrador:', error);
        res.status(500).json({ sucesso: false, mensagem: 'Erro interno do servidor' });
    }
};

exports.atualizarAdmin = async (req, res) => {
    try {
        const planetname = req.params.planetname;
        if (planetname === req.user.unique_planetname) {
            return res.status(403).json({ sucesso: false, mensagem: 'You cannot edit your own administrator privileges.' });
        }
        const { admin_canManagePlanets, admin_canManageDiscoveries, admin_canManageProjects, admin_canManageGalaxies } = req.body;

        const existingAdminResult = await query(
            'SELECT * FROM app_admin WHERE admin_id = $1',
            [planetname]
        );

        if (existingAdminResult.rows.length === 0) {
            return res.status(404).json({ sucesso: false, mensagem: 'Administrador não encontrado' });
        }

        const currentAdmin = existingAdminResult.rows[0];

        const updatedFields = {
            admin_canmanageplanets: admin_canManagePlanets !== undefined ? admin_canManagePlanets : currentAdmin.admin_canmanageplanets,
            admin_canmanagediscoveries: admin_canManageDiscoveries !== undefined ? admin_canManageDiscoveries : currentAdmin.admin_canmanagediscoveries,
            admin_canmanageprojects: admin_canManageProjects !== undefined ? admin_canManageProjects : currentAdmin.admin_canmanageprojects,
            admin_canmanagegalaxies: admin_canManageGalaxies !== undefined ? admin_canManageGalaxies : currentAdmin.admin_canmanagegalaxies
        };

        const updateResult = await query(
            'UPDATE app_admin SET admin_canmanageplanets = $1, admin_canmanagediscoveries = $2, admin_canmanageprojects = $3, admin_canmanagegalaxies = $4 WHERE admin_id = $5 RETURNING *',
            [updatedFields.admin_canmanageplanets, updatedFields.admin_canmanagediscoveries, updatedFields.admin_canmanageprojects, updatedFields.admin_canmanagegalaxies, planetname]
        );

        res.json({ sucesso: true, admin: updateResult.rows[0] });
    } catch (error) {
        console.error('Erro ao atualizar administrador:', error);
        res.status(500).json({ sucesso: false, mensagem: 'Erro interno do servidor' });
    }
};

exports.deletarAdmin = async (req, res) => {
    try {
        const planetname = req.params.planetname;
        if (planetname === req.user.unique_planetname) {
            return res.status(403).json({ sucesso: false, mensagem: 'You cannot edit your own administrator privileges.' });
        }

        const existingAdminResult = await query(
            'SELECT * FROM app_admin WHERE admin_id = $1',
            [planetname]
        );

        if (existingAdminResult.rows.length === 0) {
            return res.status(404).json({ sucesso: false, mensagem: 'Administrador não encontrado' });
        }

        await query(
            'DELETE FROM app_admin WHERE admin_id = $1',
            [planetname]
        );

        res.json({ sucesso: true, mensagem: 'Administrador excluído com sucesso' });
    } catch (error) {
        console.error('Erro ao deletar administrador:', error);

        if (error.code === '23503') {
            return res.status(400).json({
                sucesso: false,
                mensagem: 'Não é possível deletar administrador com dependências associadas'
            });
        }

        res.status(500).json({ sucesso: false, mensagem: 'Erro interno do servidor' });
    }
};
