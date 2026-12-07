const { createHash } = require('crypto');
const { query } = require('../database');

const COOKIE_NAME = 'saturnium_session';

function readCookie(req, name) {
    const cookies = (req.headers.cookie || '').split(';');
    const entry = cookies.map(part => part.trim()).find(part => part.startsWith(`${name}=`));
    if (!entry) return null;
    try {
        return decodeURIComponent(entry.slice(name.length + 1));
    } catch {
        return null;
    }
}

function hashSessionToken(token) {
    return createHash('sha256').update(token).digest('hex');
}

async function getCurrentUser(req) {
    if (!req.currentUserPromise) {
        req.currentUserPromise = (async () => {
            const token = readCookie(req, COOKIE_NAME);
            if (!token) return null;

            const result = await query(
                `SELECT p.unique_planetname, p.planet_name, p.planet_email, p.user_icon,
                        (a.admin_id IS NOT NULL) AS is_admin,
                        COALESCE(a.admin_canmanageplanets, FALSE) AS can_manage_planets,
                        COALESCE(a.admin_canmanagediscoveries, FALSE) AS can_manage_discoveries,
                        COALESCE(a.admin_canmanageprojects, FALSE) AS can_manage_projects,
                        COALESCE(a.admin_canmanagegalaxies, FALSE) AS can_manage_galaxies
                 FROM app_session s
                 JOIN planet p ON p.unique_planetname = s.planet_id
                 LEFT JOIN app_admin a ON a.admin_id = p.unique_planetname
                 WHERE s.token_hash = $1 AND s.expires_at > NOW()`,
                [hashSessionToken(token)]
            );

            if (!result.rows.length) return null;
            const row = result.rows[0];
            return {
                unique_planetname: row.unique_planetname,
                planet_name: row.planet_name,
                planet_email: row.planet_email,
                user_icon: row.user_icon,
                role: row.is_admin ? 'admin' : 'user',
                canManagePlanets: row.can_manage_planets,
                canManageDiscoveries: row.can_manage_discoveries,
                canManageProjects: row.can_manage_projects,
                canManageGalaxies: row.can_manage_galaxies
            };
        })();
    }
    return req.currentUserPromise;
}

function requireAuth(req, res, next) {
    getCurrentUser(req)
        .then(user => {
            if (!user) return res.status(401).json({ message: 'Authentication required.' });
            req.user = user;
            next();
        })
        .catch(error => {
            console.error('Could not verify session:', error);
            res.status(500).json({ message: 'Unable to verify the login session.' });
        });
}

function requirePermission(permission) {
    return (req, res, next) => {
        requireAuth(req, res, () => {
            if (!req.user[permission]) {
                return res.status(403).json({ message: 'You do not have permission to access this resource.' });
            }
            next();
        });
    };
}

module.exports = { COOKIE_NAME, hashSessionToken, readCookie, getCurrentUser, requireAuth, requirePermission };
