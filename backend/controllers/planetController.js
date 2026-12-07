const { query, pool } = require('../database');
const path = require('path');
const fs = require('fs/promises');
const { randomUUID } = require('crypto');
const sharp = require('sharp');
const { hashPassword, isValidPassword } = require('../utils/password');
const { COOKIE_NAME, hashSessionToken, readCookie } = require('../middleware/authentication');

const USER_ICONS_DIR = path.join(__dirname, '../../user_icons');

function getPlanetIconFilename(iconIdentifier) {
    if (!iconIdentifier || iconIdentifier === 'default-avatar.jpg') return null;
    const filename = iconIdentifier.endsWith('.png') ? iconIdentifier : `${iconIdentifier}.png`;
    return path.basename(filename) === filename ? filename : null;
}

exports.abrirCrudPlanet = (req, res) => {
    if (req.user) {
        res.sendFile(path.join(__dirname, '../../frontend/planet/planet.html'));
    } else {
        res.redirect('/login');
    }
};

exports.listarPlanets = async (req, res) => {
    try {
        const result = await query('SELECT unique_planetname, planet_name, planet_email, user_icon FROM planet ORDER BY unique_planetname');
        res.json({ sucesso: true, planets: result.rows });
    } catch (error) {
        console.error('Erro ao listar contas:', error);
        res.status(500).json({ sucesso: false, mensagem: 'Internal error in the server' });
    }
};

exports.criarPlanet = async (req, res) => {
    try {
        const { unique_planetname, planet_name, planet_email, password } = req.body;

        if (!unique_planetname || !planet_name || !planet_email || !password) {
            return res.status(400).json({
                sucesso: false,
                mensagem: 'Planet name, display name, e-mail, and password are required.'
            });
        }

        if (!/^[A-Za-z0-9_-]{1,64}$/.test(unique_planetname)) {
            return res.status(400).json({
                sucesso: false,
                mensagem: 'Unique planet name can contain only letters, numbers, underscores, and hyphens.'
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(planet_email)) {
            return res.status(400).json({
                sucesso: false,
                mensagem: 'Formato de e-mail inválido'
            });
        }

        if (!isValidPassword(password)) {
            return res.status(400).json({ sucesso: false, mensagem: 'Password must be 8–72 bytes long.' });
        }

        const passwordHash = await hashPassword(password);
        const result = await query(
            `INSERT INTO planet (unique_planetname, planet_name, planet_email, password_hash)
             VALUES ($1, $2, $3, $4)
             RETURNING unique_planetname, planet_name, planet_email, user_icon`,
            [unique_planetname, planet_name, planet_email.trim().toLowerCase(), passwordHash]
        );
        res.status(201).json({ sucesso: true, planet: result.rows[0] });
    } catch (error) {
        console.error('Erro whilst creating planet:', error);

        if (error.code === '23505') {
            return res.status(400).json({
                sucesso: false,
                mensagem: 'Unique planet name already in use'
            });
        }

        if (error.code === '23502') {
            return res.status(400).json({
                sucesso: false,
                mensagem: 'Required data not filled'
            });
        }

        res.status(500).json({ sucesso: false, mensagem: 'Internal error in the server' });
    }
};

exports.obterPlanet = async (req, res) => {
    try {
        const planetname = req.params.planetname;

        if (!planetname) {
            return res.status(400).json({ sucesso: false, mensagem: 'Planet name is required' });
        }

        const result = await query(
            'SELECT unique_planetname, planet_name, planet_email, user_icon FROM planet WHERE unique_planetname = $1',
            [planetname]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ sucesso: false, mensagem: 'Planet not found' });
        }

        res.json({ sucesso: true, planet: result.rows[0] });
    } catch (error) {
        console.error('Erro ao obter conta:', error);
        res.status(500).json({ sucesso: false, mensagem: 'Internal error in server' });
    }
};

exports.uploadPlanetIcon = async (req, res) => {
    let savedPath;
    let tempPath;
    try {
        const planetname = req.params.planetname;
        if (planetname === req.user.unique_planetname) {
            return res.status(403).json({ sucesso: false, mensagem: 'You cannot edit your own account here.' });
        }
        if (!/^[A-Za-z0-9_-]{1,64}$/.test(planetname)) {
            return res.status(400).json({ sucesso: false, mensagem: 'Unique planet name cannot be used as a safe icon filename.' });
        }
        if (!req.file) {
            return res.status(400).json({ sucesso: false, mensagem: 'Choose an image file first.' });
        }

        const planetResult = await query(
            'SELECT user_icon FROM planet WHERE unique_planetname = $1',
            [planetname]
        );
        if (!planetResult.rows.length) {
            return res.status(404).json({ sucesso: false, mensagem: 'Planet not found.' });
        }

        const iconIdentifier = planetname;
        const iconFilename = `${iconIdentifier}.png`;
        const tempFilename = `${planetname}.${randomUUID()}.tmp.png`;
        savedPath = path.join(USER_ICONS_DIR, iconFilename);
        tempPath = path.join(USER_ICONS_DIR, tempFilename);
        const imageBuffer = await sharp(req.file.buffer)
            .rotate()
            .resize(256, 256, { fit: 'cover' })
            .png()
            .toBuffer();
        await fs.mkdir(USER_ICONS_DIR, { recursive: true });
        await fs.writeFile(tempPath, imageBuffer, { flag: 'wx' });
        await fs.rename(tempPath, savedPath);

        await query('UPDATE planet SET user_icon = $1 WHERE unique_planetname = $2', [iconIdentifier, planetname]);

        const previousIcon = planetResult.rows[0].user_icon;
        const previousFilename = getPlanetIconFilename(previousIcon);
        if (previousFilename && previousFilename !== iconFilename) {
            await fs.unlink(path.join(USER_ICONS_DIR, previousFilename)).catch(() => {});
        }

        res.json({ sucesso: true, user_icon: iconIdentifier });
    } catch (error) {
        if (tempPath) await fs.unlink(tempPath).catch(() => {});
        console.error('Error saving planet icon:', error);
        if (/unsupported image format|input buffer contains|invalid image/i.test(error.message || '')) {
            return res.status(400).json({ sucesso: false, mensagem: 'The selected file is not a valid planet icon image.' });
        }
        res.status(500).json({ sucesso: false, mensagem: 'Could not save this planet icon.' });
    }
};

exports.atualizarPlanet = async (req, res) => {
    try {
        const planetname = req.params.planetname;
        if (planetname === req.user.unique_planetname) {
            return res.status(403).json({ sucesso: false, mensagem: 'You cannot edit your own account here.' });
        }
        const { planet_name, planet_email, password } = req.body;

        if (planet_email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(planet_email)) {
                return res.status(400).json({
                    sucesso: false,
                    mensagem: 'Incorrect email adress'
                });
            }
        }

        const existingPlanetResult = await query(
            'SELECT * FROM planet WHERE unique_planetname = $1',
            [planetname]
        );

        if (existingPlanetResult.rows.length === 0) {
            return res.status(404).json({ sucesso: false, mensagem: 'Planet not found' });
        }

        const currentPlanet = existingPlanetResult.rows[0];

        if (password && !isValidPassword(password)) {
            return res.status(400).json({ sucesso: false, mensagem: 'Password must be 8–72 bytes long.' });
        }

        const updatedFields = {
            planet_name: planet_name !== undefined ? planet_name : currentPlanet.planet_name,
            planet_email: planet_email !== undefined ? planet_email.trim().toLowerCase() : currentPlanet.planet_email
        };

        const passwordHash = password ? await hashPassword(password) : currentPlanet.password_hash;
        const updateResult = await query(
            `UPDATE planet SET planet_name = $1, planet_email = $2, password_hash = $3
             WHERE unique_planetname = $4
             RETURNING unique_planetname, planet_name, planet_email, user_icon`,
            [updatedFields.planet_name, updatedFields.planet_email, passwordHash, planetname]
        );

        if (password) {
            const currentToken = readCookie(req, COOKIE_NAME);
            if (currentToken) {
                await query(
                    'DELETE FROM app_session WHERE planet_id = $1 AND token_hash <> $2',
                    [planetname, hashSessionToken(currentToken)]
                );
            } else {
                await query('DELETE FROM app_session WHERE planet_id = $1', [planetname]);
            }
        }

        res.json({ sucesso: true, planet: updateResult.rows[0] });
    } catch (error) {
        console.error('Erro ao atualizar conta:', error);

        if (error.code === '23505') {
            return res.status(400).json({
                sucesso: false,
                mensagem: 'E-mail is already being used by other person'
            });
        }

        res.status(500).json({ sucesso: false, mensagem: 'Internal error in the server' });
    }
};

exports.deletarPlanet = async (req, res) => {
    const client = await pool.connect();
    let removedIcon = null;
    try {
        const planetname = req.params.planetname;
        if (planetname === req.user.unique_planetname) {
            return res.status(403).json({ sucesso: false, mensagem: 'You cannot delete your own account here.' });
        }

        await client.query('BEGIN');
        const existingPlanetResult = await client.query(
            'SELECT user_icon FROM planet WHERE unique_planetname = $1 FOR UPDATE',
            [planetname]
        );

        if (existingPlanetResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ sucesso: false, mensagem: 'Planet not found' });
        }

        removedIcon = existingPlanetResult.rows[0].user_icon;
        await client.query('DELETE FROM app_admin WHERE admin_id = $1', [planetname]);
        await client.query('DELETE FROM public.discovery WHERE planet_id=$1', [planetname]);
        await client.query('DELETE FROM public.project WHERE owner_id=$1', [planetname]);
        await client.query('DELETE FROM public.galaxy WHERE owner_id=$1', [planetname]);
        await client.query('DELETE FROM public.galaxy_system_member WHERE planet_id=$1', [planetname]);
        await client.query('DELETE FROM public.galaxy_member WHERE planet_id=$1', [planetname]);
        await client.query('DELETE FROM public.project_member WHERE planet_id=$1', [planetname]);
        await client.query(
            'DELETE FROM planet WHERE unique_planetname = $1',
            [planetname]
        );
        await client.query('COMMIT');

        const removedIconFilename = getPlanetIconFilename(removedIcon);
        if (removedIconFilename) {
            await fs.unlink(path.join(USER_ICONS_DIR, removedIconFilename)).catch(() => {});
        }

        res.json({ sucesso: true, mensagem: 'The planet has been deleted succesfully' });
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        console.error('Error whilst trying to delete the planet:', error);

        if (error.code === '23503') {
            return res.status(400).json({
                sucesso: false,
                mensagem: 'Delete the discoveries of the planet before proceeding witht the exclusion.'
            });
        }

        res.status(500).json({ sucesso: false, mensagem: 'Internal error in the server' });
    } finally {
        client.release();
    }
};
