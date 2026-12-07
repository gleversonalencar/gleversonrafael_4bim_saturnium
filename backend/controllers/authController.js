const { randomBytes, randomUUID } = require('crypto');
const path = require('path');
const fs = require('fs/promises');
const sharp = require('sharp');
const { query } = require('../database');
const { hashPassword, verifyPassword, isValidPassword } = require('../utils/password');
const { COOKIE_NAME, hashSessionToken, getCurrentUser, readCookie } = require('../middleware/authentication');

const SESSION_LENGTH_DAYS = 7;

function cookieOptions(maxAgeSeconds) {
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`;
}

function userResponse(user) {
    return {
        unique_planetname: user.unique_planetname,
        planet_name: user.planet_name,
        planet_email: user.planet_email,
        user_icon: user.user_icon,
        role: user.role,
        canManagePlanets: user.canManagePlanets,
        canManageDiscoveries: user.canManageDiscoveries,
        canManageProjects: user.canManageProjects,
        canManageGalaxies: user.canManageGalaxies
    };
}

exports.login = async (req, res) => {
    try {
        const email = String(req.body.email || '').trim().toLowerCase();
        const password = String(req.body.password || '');
        if (!email || !password) {
            return res.status(400).json({ message: 'Enter your e-mail and password.' });
        }

        const result = await query(
            'SELECT unique_planetname, password_hash FROM planet WHERE LOWER(planet_email) = $1',
            [email]
        );
        const planet = result.rows[0];
        const validPassword = planet && await verifyPassword(password, planet.password_hash);
        if (!validPassword) {
            return res.status(401).json({ message: 'The e-mail or password is incorrect.' });
        }

        const token = randomBytes(32).toString('base64url');
        const tokenHash = hashSessionToken(token);
        await query('DELETE FROM app_session WHERE expires_at <= NOW()');
        await query(
            `INSERT INTO app_session (token_hash, planet_id, expires_at)
             VALUES ($1, $2, NOW() + ($3 * INTERVAL '1 day'))`,
            [tokenHash, planet.unique_planetname, SESSION_LENGTH_DAYS]
        );

        res.setHeader('Set-Cookie', `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_LENGTH_DAYS * 24 * 60 * 60}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
        const currentUser = await getCurrentUser({ headers: { cookie: `${COOKIE_NAME}=${encodeURIComponent(token)}` } });
        res.json({ message: 'Login successful.', user: userResponse(currentUser) });
    } catch (error) {
        console.error('Login failed:', error);
        res.status(500).json({ message: 'Unable to log in right now.' });
    }
};

exports.signup = async (req, res) => {
    try {
        const uniquePlanetname = String(req.body.unique_planetname || '').trim().toLowerCase();
        const planetName = String(req.body.planet_name || '').trim();
        const planetEmail = String(req.body.planet_email || '').trim().toLowerCase();
        const password = String(req.body.password || '');

        if (!/^[a-z0-9_-]{1,64}$/.test(uniquePlanetname)) {
            return res.status(400).json({ message: 'Use 1–64 letters, numbers, underscores, or hyphens for your unique planet name.' });
        }
        if (!planetName || planetName.length > 100) {
            return res.status(400).json({ message: 'Enter a display name up to 100 characters long.' });
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(planetEmail)) {
            return res.status(400).json({ message: 'Enter a valid e-mail address.' });
        }
        if (!isValidPassword(password)) {
            return res.status(400).json({ message: 'Your password must be 8–72 bytes long.' });
        }

        const passwordHash = await hashPassword(password);
        const result = await query(
            `INSERT INTO planet (unique_planetname, planet_name, planet_email, password_hash)
             VALUES ($1, $2, $3, $4)
             RETURNING unique_planetname, planet_name, planet_email, user_icon`,
            [uniquePlanetname, planetName, planetEmail, passwordHash]
        );

        const token = randomBytes(32).toString('base64url');
        await query(
            `INSERT INTO app_session (token_hash, planet_id, expires_at)
             VALUES ($1, $2, NOW() + ($3 * INTERVAL '1 day'))`,
            [hashSessionToken(token), uniquePlanetname, SESSION_LENGTH_DAYS]
        );
        res.setHeader('Set-Cookie', `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_LENGTH_DAYS * 24 * 60 * 60}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
        res.status(201).json({ message: 'Your Saturnium account is ready.', user: userResponse({ ...result.rows[0], role: 'user', canManagePlanets: false, canManageDiscoveries: false, canManageProjects: false, canManageGalaxies: false }) });
    } catch (error) {
        console.error('Sign-up failed:', error);
        if (error.code === '23505') {
            return res.status(409).json({ message: 'That unique planet name or e-mail is already in use.' });
        }
        res.status(500).json({ message: 'Unable to create your account right now.' });
    }
};

exports.currentUser = async (req, res) => {
    try {
        const user = await getCurrentUser(req);
        if (!user) return res.status(401).json({ message: 'Authentication required.' });
        res.json({ user: userResponse(user) });
    } catch (error) {
        console.error('Could not load current user:', error);
        res.status(500).json({ message: 'Unable to load the current user.' });
    }
};

exports.updateCurrentUser = async (req, res) => {
    try {
        const { planet_name, planet_email, current_password, new_password } = req.body;
        const name = planet_name === undefined ? undefined : String(planet_name).trim();
        const email = planet_email === undefined ? undefined : String(planet_email).trim().toLowerCase();
        const changingPassword = Boolean(current_password || new_password);

        if (name !== undefined && (!name || name.length > 100)) {
            return res.status(400).json({ message: 'Enter a display name up to 100 characters long.' });
        }
        if (email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({ message: 'Enter a valid e-mail address.' });
        }
        if (changingPassword && (!current_password || !new_password)) {
            return res.status(400).json({ message: 'Enter both your current and new password.' });
        }

        let nextPasswordHash;
        if (changingPassword) {
            if (!isValidPassword(new_password)) {
                return res.status(400).json({ message: 'The new password must be 8–72 bytes long.' });
            }
            const passwordResult = await query(
                'SELECT password_hash FROM planet WHERE unique_planetname = $1',
                [req.user.unique_planetname]
            );
            if (!passwordResult.rows.length ||
                !await verifyPassword(current_password, passwordResult.rows[0].password_hash)) {
                return res.status(400).json({ message: 'Your current password is incorrect.' });
            }
            nextPasswordHash = await hashPassword(new_password);
        }

        if (name === undefined && email === undefined && !changingPassword) {
            return res.status(400).json({ message: 'There are no settings to save.' });
        }

        const token = readCookie(req, COOKIE_NAME);
        const result = await query(
            `UPDATE planet
             SET planet_name = COALESCE($1, planet_name),
                 planet_email = COALESCE($2, planet_email),
                 password_hash = COALESCE($3, password_hash)
             WHERE unique_planetname = $4
             RETURNING unique_planetname, planet_name, planet_email, user_icon`,
            [name, email, nextPasswordHash || null, req.user.unique_planetname]
        );

        if (!result.rows.length) return res.status(404).json({ message: 'Planet not found.' });
        if (changingPassword) {
            if (token) {
                await query(
                    'DELETE FROM app_session WHERE planet_id = $1 AND token_hash <> $2',
                    [req.user.unique_planetname, hashSessionToken(token)]
                );
            } else {
                await query('DELETE FROM app_session WHERE planet_id = $1', [req.user.unique_planetname]);
            }
        }
        res.json({ user: result.rows[0] });
    } catch (error) {
        console.error('Could not update current planet settings:', error);
        if (error.code === '23505') {
            return res.status(409).json({ message: 'That e-mail address is already in use.' });
        }
        res.status(500).json({ message: 'Could not save your settings right now.' });
    }
};

exports.uploadCurrentUserIcon = async (req, res) => {
    let tempPath;
    let savedPath;
    try {
        if (!req.file) return res.status(400).json({ message: 'Choose an image file first.' });

        const planetname = req.user.unique_planetname;
        if (!/^[A-Za-z0-9_.-]{1,64}$/.test(planetname) || planetname === '.' || planetname === '..') {
            return res.status(400).json({ message: 'Your unique planet name cannot be used for an icon file.' });
        }
        const filename = `${planetname}.png`;
        const iconsDirectory = path.join(__dirname, '../../user_icons');
        tempPath = path.join(iconsDirectory, `${planetname}.${randomUUID()}.tmp.png`);
        savedPath = path.join(iconsDirectory, filename);

        const iconBuffer = await sharp(req.file.buffer)
            .rotate()
            .resize(256, 256, { fit: 'cover' })
            .png()
            .toBuffer();
        await fs.mkdir(iconsDirectory, { recursive: true });
        await fs.writeFile(tempPath, iconBuffer, { flag: 'wx' });
        await fs.rename(tempPath, savedPath);
        await query('UPDATE planet SET user_icon = $1 WHERE unique_planetname = $2', [planetname, planetname]);

        res.json({ user_icon: planetname });
    } catch (error) {
        if (tempPath) await fs.unlink(tempPath).catch(() => {});
        console.error('Could not save current planet icon:', error);
        if (/unsupported image format|input buffer contains|invalid image/i.test(error.message || '')) {
            return res.status(400).json({ message: 'The selected file is not a valid image.' });
        }
        res.status(500).json({ message: 'Could not save your planet icon right now.' });
    }
};

exports.logout = async (req, res) => {
    try {
        const token = req.headers.cookie
            ?.split(';')
            .map(part => part.trim())
            .find(part => part.startsWith(`${COOKIE_NAME}=`))
            ?.slice(COOKIE_NAME.length + 1);
        if (token) {
            try {
                await query('DELETE FROM app_session WHERE token_hash = $1', [hashSessionToken(decodeURIComponent(token))]);
            } catch {
                // A malformed cookie should still be cleared from the browser.
            }
        }
        res.setHeader('Set-Cookie', cookieOptions(0));
        res.json({ message: 'Logged out.' });
    } catch (error) {
        console.error('Logout failed:', error);
        res.status(500).json({ message: 'Unable to log out right now.' });
    }
};

