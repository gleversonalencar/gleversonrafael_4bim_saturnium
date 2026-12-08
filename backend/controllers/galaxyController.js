const fs = require('fs/promises');
const path = require('path');
const sharp = require('sharp');
const { query, pool } = require('../database');
const galaxyImageDirectory = path.join(__dirname, '../../images/galaxies');
async function saveGalaxyImage(file, galaxyId, kind) {
    if (!file) return null;
    const buffer = await sharp(file.buffer).rotate().resize(kind === 'cover' ? 1600 : 512, kind === 'cover' ? 700 : 512, { fit: kind === 'cover' ? 'cover' : 'contain' }).png().toBuffer();
    await fs.mkdir(galaxyImageDirectory, { recursive: true });
    const filename = `${galaxyId}-${kind}.png`;
    await fs.writeFile(path.join(galaxyImageDirectory, filename), buffer);
    return filename;
}

const idValue = value => {
    const id = Number.parseInt(value, 10);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
};

function galaxyId(value) { return idValue(value); }
function systemId(value) { return value === null || value === '' || value === undefined ? null : idValue(value); }

function parseSelections(value, key) {
    let rows = value;
    if (typeof rows === 'string') {
        try { rows = JSON.parse(rows); } catch { rows = []; }
    }
    if (rows === undefined || rows === null || rows === '') return [];
    if (!Array.isArray(rows)) throw Object.assign(new Error(`Choose valid ${key}.`), { status: 400 });
    const unique = new Map();
    for (const row of rows) {
        const id = idValue(row?.id ?? row?.[key === 'projects' ? 'project_id' : 'discovery_id']);
        const system = systemId(row?.system_id);
        if (!id || (row?.system_id && !system)) throw Object.assign(new Error(`Choose valid ${key} and systems.`), { status: 400 });
        unique.set(String(id), { id, system_id: system });
    }
    return [...unique.values()];
}

async function canViewGalaxy(id, planetId) {
    const result = await query(`SELECT g.is_public, g.owner_id,
        EXISTS (SELECT 1 FROM public.galaxy_member gm WHERE gm.galaxy_id=g.galaxy_id AND gm.planet_id=$2 AND gm.status='accepted') AS is_member
        FROM public.galaxy g WHERE g.galaxy_id=$1`, [id, planetId]);
    if (!result.rows.length) return false;
    const galaxy = result.rows[0];
    return galaxy.is_public || galaxy.owner_id === planetId || galaxy.is_member;
}

exports.mine = async (req, res) => {
    try {
        const term = String(req.query.q || '').trim();
        const [galaxies, invitations, requests] = await Promise.all([
            query(`SELECT g.galaxy_id,g.owner_id,g.name,g.description,g.country,g.region,g.city,g.is_public,g.icon_id,g.cover_id,g.updated_at,
                owner.planet_name AS owner_name,(g.owner_id=$1) AS is_owner,
                (SELECT COUNT(*)::int FROM public.galaxy_member m WHERE m.galaxy_id=g.galaxy_id AND m.status='accepted') AS member_count,
                (SELECT COUNT(*)::int FROM public.galaxy_system s WHERE s.galaxy_id=g.galaxy_id) AS system_count
                FROM public.galaxy g JOIN public.planet owner ON owner.unique_planetname=g.owner_id
                WHERE (g.owner_id=$1 OR EXISTS (SELECT 1 FROM public.galaxy_member m WHERE m.galaxy_id=g.galaxy_id AND m.planet_id=$1 AND m.status='accepted'))
                AND ($2='' OR g.name ILIKE $3 OR g.country ILIKE $3 OR g.region ILIKE $3 OR g.city ILIKE $3)
                ORDER BY g.updated_at DESC`, [req.user.unique_planetname, term, `%${term}%`]),
            query(`SELECT gm.galaxy_id,g.name,g.country,g.region,g.city,g.is_public,g.owner_id,p.planet_name AS owner_name,gm.created_at
                FROM public.galaxy_member gm JOIN public.galaxy g ON g.galaxy_id=gm.galaxy_id JOIN public.planet p ON p.unique_planetname=g.owner_id
                WHERE gm.planet_id=$1 AND gm.status='invited' ORDER BY gm.created_at DESC`, [req.user.unique_planetname]),
            query(`SELECT gm.galaxy_id,g.name,g.country,g.region,g.city,g.is_public,g.owner_id,p.planet_name AS owner_name,gm.created_at
                FROM public.galaxy_member gm JOIN public.galaxy g ON g.galaxy_id=gm.galaxy_id JOIN public.planet p ON p.unique_planetname=g.owner_id
                WHERE gm.planet_id=$1 AND gm.status='requested' ORDER BY gm.created_at DESC`, [req.user.unique_planetname])
        ]);
        res.json({ galaxies: galaxies.rows, invitations: invitations.rows, requests: requests.rows });
    } catch (error) {
        console.error('Could not load your galaxies:', error);
        res.status(500).json({ message: 'Could not load your galaxies right now.' });
    }
};

exports.eligible = async (req, res) => {
    try {
        const term = String(req.query.q || '').trim();
        const rows = await query(`SELECT g.galaxy_id,g.name,g.owner_id,
            (g.owner_id=$1) AS is_owner
            FROM public.galaxy g WHERE ($2='' OR g.name ILIKE $3)
            AND (g.owner_id=$1 OR EXISTS (SELECT 1 FROM public.galaxy_member m WHERE m.galaxy_id=g.galaxy_id AND m.planet_id=$1 AND m.status='accepted'))
            ORDER BY g.name LIMIT 40`, [req.user.unique_planetname, term, `%${term}%`]);
        const galaxyRows = await Promise.all(rows.rows.map(async galaxy => {
            const systems = await query(`SELECT s.system_id,s.name,s.color_index
                FROM public.galaxy_system s WHERE s.galaxy_id=$1 AND ($2 OR EXISTS (
                    SELECT 1 FROM public.galaxy_system_member sm WHERE sm.system_id=s.system_id AND sm.planet_id=$3
                )) ORDER BY s.name`, [galaxy.galaxy_id, galaxy.is_owner, req.user.unique_planetname]);
            return { ...galaxy, systems: systems.rows };
        }));
        res.json({ galaxies: galaxyRows });
    } catch (error) {
        console.error('Could not list eligible galaxies:', error);
        res.status(500).json({ message: 'Could not search galaxies right now.' });
    }
};

exports.publicList = async (req, res) => {
    try {
        const q = String(req.query.q || '').trim();
        const country = String(req.query.country || '').trim();
        const region = String(req.query.region || '').trim();
        const city = String(req.query.city || '').trim();
        const result = await query(`SELECT g.galaxy_id,g.owner_id,g.name,g.description,g.country,g.region,g.city,g.icon_id,g.cover_id,
                owner.planet_name AS owner_name,
                (SELECT COUNT(*)::int FROM public.galaxy_member gm WHERE gm.galaxy_id=g.galaxy_id AND gm.status='accepted') AS member_count,
                (SELECT COUNT(*)::int FROM public.galaxy_system s WHERE s.galaxy_id=g.galaxy_id) AS system_count
            FROM public.galaxy g JOIN public.planet owner ON owner.unique_planetname=g.owner_id
            WHERE g.is_public=TRUE AND ($1='' OR g.name ILIKE $2 OR g.description ILIKE $2)
                AND ($3='' OR g.country ILIKE $3) AND ($4='' OR g.region ILIKE $4) AND ($5='' OR g.city ILIKE $5)
            ORDER BY g.name LIMIT 100`, [q, `%${q}%`, country, region, city]);
        res.json({ galaxies: result.rows });
    } catch (error) {
        console.error('Could not browse public galaxies:', error);
        res.status(500).json({ message: 'Could not browse galaxies right now.' });
    }
};

exports.adminList = async (req, res) => {
    try {
        const term = String(req.query.q || '').trim();
        const result = await query(`SELECT g.galaxy_id,g.owner_id,p.planet_name AS owner_name,g.name,g.description,
                g.country,g.region,g.city,g.is_public,g.created_at,g.updated_at,
                (SELECT COUNT(*)::int FROM public.galaxy_member gm WHERE gm.galaxy_id=g.galaxy_id AND gm.status='accepted') AS member_count,
                (SELECT COUNT(*)::int FROM public.galaxy_system s WHERE s.galaxy_id=g.galaxy_id) AS system_count
            FROM public.galaxy g JOIN public.planet p ON p.unique_planetname=g.owner_id
            WHERE ($1='' OR g.name ILIKE $2 OR g.owner_id ILIKE $2 OR g.country ILIKE $2 OR g.region ILIKE $2 OR g.city ILIKE $2)
            ORDER BY g.updated_at DESC LIMIT 500`, [term, `%${term}%`]);
        res.json({ galaxies: result.rows });
    } catch (error) {
        console.error('Could not load galaxies for administration:', error);
        res.status(500).json({ message: 'Could not load galaxies right now.' });
    }
};

exports.adminGet = async (req, res) => {
    try {
        const id = galaxyId(req.params.id);
        if (!id) return res.status(400).json({ message: 'Enter a valid galaxy ID.' });
        const result = await query(`SELECT g.*,p.planet_name AS owner_name,p.user_icon AS owner_icon
            FROM public.galaxy g JOIN public.planet p ON p.unique_planetname=g.owner_id WHERE g.galaxy_id=$1`, [id]);
        if (!result.rows.length) return res.status(404).json({ message: 'Galaxy not found.' });
        res.json({ galaxy: result.rows[0] });
    } catch (error) {
        console.error('Could not load galaxy for administration:', error);
        res.status(500).json({ message: 'Could not load this galaxy right now.' });
    }
};

exports.adminCreate = async (req, res) => {
    const client = await pool.connect();
    try {
        const owner = String(req.body.owner_id || '').trim();
        const name = String(req.body.name || '').trim();
        const description = String(req.body.description || '').trim();
        const country = String(req.body.country || '').trim();
        const region = String(req.body.region || '').trim();
        const city = String(req.body.city || '').trim();
        if (!owner || !name || name.length > 120 || description.length > 5000 || !country || country.length > 100 || region.length > 100 || city.length > 100) return res.status(400).json({ message: 'Check the owner, galaxy name, location, and description.' });
        await client.query('BEGIN');
        const result = await client.query(`INSERT INTO public.galaxy(owner_id,name,description,country,region,city,is_public)
            VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING galaxy_id`, [owner,name,description,country,region,city,req.body.is_public !== false && req.body.is_public !== 'false']);
        await client.query(`INSERT INTO public.galaxy_member(galaxy_id,planet_id,status) VALUES($1,$2,'accepted') ON CONFLICT(galaxy_id,planet_id) DO UPDATE SET status='accepted'`, [result.rows[0].galaxy_id,owner]);
        await client.query('COMMIT');
        const id = result.rows[0].galaxy_id;
        const icon = await saveGalaxyImage(req.files?.icon?.[0], id, 'icon');
        const cover = await saveGalaxyImage(req.files?.cover?.[0], id, 'cover');
        if (icon || cover) await query('UPDATE public.galaxy SET icon_id=COALESCE($2,icon_id),cover_id=COALESCE($3,cover_id) WHERE galaxy_id=$1', [id,icon,cover]);
        res.status(201).json({ galaxy_id: id, message: 'Galaxy created.' });
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        if (error.code === '23503') return res.status(404).json({ message: 'Owner planet not found.' });
        console.error('Could not create galaxy as administrator:', error);
        res.status(500).json({ message: 'Could not create this galaxy right now.' });
    } finally { client.release(); }
};

exports.adminUpdate = async (req, res) => {
    try {
        const id = galaxyId(req.params.id);
        const owner = String(req.body.owner_id || '').trim();
        const name = String(req.body.name || '').trim();
        const description = String(req.body.description || '').trim();
        const country = String(req.body.country || '').trim();
        const region = String(req.body.region || '').trim();
        const city = String(req.body.city || '').trim();
        if (!id || !owner || !name || name.length > 120 || description.length > 5000 || !country || country.length > 100 || region.length > 100 || city.length > 100) return res.status(400).json({ message: 'Check the owner, galaxy name, location, and description.' });
        const result = await query(`UPDATE public.galaxy SET owner_id=$1,name=$2,description=$3,country=$4,region=$5,city=$6,is_public=$7,updated_at=NOW()
            WHERE galaxy_id=$8 RETURNING galaxy_id`, [owner,name,description,country,region,city,req.body.is_public === true || req.body.is_public === 'true',id]);
        if (!result.rows.length) return res.status(404).json({ message: 'Galaxy not found.' });
        await query(`INSERT INTO public.galaxy_member(galaxy_id,planet_id,status) VALUES($1,$2,'accepted') ON CONFLICT(galaxy_id,planet_id) DO UPDATE SET status='accepted'`, [id,owner]);
        const icon = await saveGalaxyImage(req.files?.icon?.[0], id, 'icon');
        const cover = await saveGalaxyImage(req.files?.cover?.[0], id, 'cover');
        if (icon || cover) await query('UPDATE public.galaxy SET icon_id=COALESCE($2,icon_id),cover_id=COALESCE($3,cover_id) WHERE galaxy_id=$1', [id,icon,cover]);
        res.json({ message: 'Galaxy updated.' });
    } catch (error) {
        if (error.code === '23503') return res.status(404).json({ message: 'Owner planet not found.' });
        console.error('Could not update galaxy as administrator:', error);
        res.status(500).json({ message: 'Could not update this galaxy right now.' });
    }
};

exports.adminDelete = async (req, res) => {
    try {
        const id = galaxyId(req.params.id);
        if (!id) return res.status(400).json({ message: 'Enter a valid galaxy ID.' });
        const result = await query('DELETE FROM public.galaxy WHERE galaxy_id=$1 RETURNING galaxy_id', [id]);
        if (!result.rows.length) return res.status(404).json({ message: 'Galaxy not found.' });
        res.json({ message: 'Galaxy deleted.' });
    } catch (error) {
        console.error('Could not delete galaxy as administrator:', error);
        res.status(500).json({ message: 'Could not delete this galaxy right now.' });
    }
};

exports.create = async (req, res) => {
    try {
        const name = String(req.body.name || '').trim();
        const description = String(req.body.description || '').trim();
        const country = String(req.body.country || '').trim();
        const region = String(req.body.region || '').trim();
        const city = String(req.body.city || '').trim();
        if (!name || name.length > 120 || description.length > 5000 || !country || country.length > 100 || region.length > 100 || city.length > 100) {
            return res.status(400).json({ message: 'Enter a name, country, and a description/location within the allowed lengths.' });
        }
        const result = await query(`WITH created_galaxy AS (
                INSERT INTO public.galaxy(owner_id,name,description,country,region,city,is_public)
                VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING galaxy_id
            ) INSERT INTO public.galaxy_member(galaxy_id,planet_id,status)
              SELECT galaxy_id,$1,'accepted' FROM created_galaxy RETURNING galaxy_id`,
            [req.user.unique_planetname, name, description, country, region, city, req.body.is_public !== false && req.body.is_public !== 'false']);
        res.status(201).json({ galaxy_id: result.rows[0].galaxy_id, message: 'Galaxy created.' });
    } catch (error) {
        console.error('Could not create galaxy:', error);
        res.status(500).json({ message: 'Could not create this galaxy right now.' });
    }
};

exports.get = async (req, res) => {
    try {
        const id = galaxyId(req.params.id);
        if (!id) return res.status(400).json({ message: 'Enter a valid galaxy ID.' });
        const result = await query(`SELECT g.*,p.planet_name AS owner_name,p.user_icon AS owner_icon,
                (g.owner_id=$2) AS is_owner,
                EXISTS(SELECT 1 FROM public.galaxy_follow gf WHERE gf.galaxy_id=g.galaxy_id AND gf.follower_id=$2) AS is_following,
                EXISTS(SELECT 1 FROM public.galaxy_member gm WHERE gm.galaxy_id=g.galaxy_id AND gm.planet_id=$2 AND gm.status='accepted') AS is_member,
                (SELECT gm.status FROM public.galaxy_member gm WHERE gm.galaxy_id=g.galaxy_id AND gm.planet_id=$2) AS membership_status,
                (SELECT COUNT(*)::int FROM public.galaxy_member gm WHERE gm.galaxy_id=g.galaxy_id AND gm.status='accepted') AS member_count
            FROM public.galaxy g JOIN public.planet p ON p.unique_planetname=g.owner_id WHERE g.galaxy_id=$1`, [id, req.user.unique_planetname]);
        if (!result.rows.length || !(await canViewGalaxy(id, req.user.unique_planetname))) return res.status(404).json({ message: 'Galaxy not found.' });
        const galaxy = result.rows[0];
        const [systems, members, projects, discoveries, requests, invitations] = await Promise.all([
            query(`SELECT s.system_id,s.name,s.description,s.color_index,
                    (SELECT COUNT(*)::int FROM public.galaxy_system_member sm JOIN public.galaxy_member gm ON gm.galaxy_id=sm.galaxy_id AND gm.planet_id=sm.planet_id WHERE sm.system_id=s.system_id AND gm.status='accepted') AS member_count,
                    (SELECT COUNT(*)::int FROM public.galaxy_project gp WHERE gp.system_id=s.system_id)+(SELECT COUNT(*)::int FROM public.galaxy_discovery gd WHERE gd.system_id=s.system_id) AS content_count
                FROM public.galaxy_system s WHERE s.galaxy_id=$1 ORDER BY s.created_at`, [id]),
            query(`SELECT people.*,(SELECT COALESCE(array_agg(sm.system_id),ARRAY[]::bigint[]) FROM public.galaxy_system_member sm WHERE sm.galaxy_id=$1 AND sm.planet_id=people.planet_id) AS system_ids FROM (
                    SELECT p.unique_planetname AS planet_id,p.planet_name,p.user_icon,'owner'::text AS member_role,g.created_at
                    FROM public.galaxy g JOIN public.planet p ON p.unique_planetname=g.owner_id WHERE g.galaxy_id=$1
                    UNION ALL
                    SELECT p.unique_planetname,p.planet_name,p.user_icon,'member'::text,gm.created_at
                    FROM public.galaxy_member gm JOIN public.planet p ON p.unique_planetname=gm.planet_id
                    WHERE gm.galaxy_id=$1 AND gm.status='accepted' AND gm.planet_id<>(SELECT owner_id FROM public.galaxy WHERE galaxy_id=$1)
                ) people ORDER BY member_role,planet_name`, [id]),
            query(`SELECT DISTINCT p.project_id,p.title,p.description,p.icon_id,p.cover_id,p.owner_id,owner.planet_name AS owner_name,
                    gp.system_id,s.name AS system_name,gp.linked_at,
                    (p.owner_id=$2 OR EXISTS(SELECT 1 FROM public.project_member pm WHERE pm.project_id=p.project_id AND pm.planet_id=$2 AND pm.status='accepted')) AS can_edit
                FROM public.galaxy_project gp JOIN public.project p ON p.project_id=gp.project_id JOIN public.planet owner ON owner.unique_planetname=p.owner_id
                LEFT JOIN public.galaxy_system s ON s.system_id=gp.system_id WHERE gp.galaxy_id=$1 ORDER BY gp.linked_at DESC`, [id, req.user.unique_planetname]),
            query(`WITH shared AS (
                    SELECT gd.discovery_id,gd.system_id,gd.linked_at FROM public.galaxy_discovery gd WHERE gd.galaxy_id=$1
                    UNION
                    SELECT pd.discovery_id,gp.system_id,gp.linked_at FROM public.galaxy_project gp JOIN public.project_discovery pd ON pd.project_id=gp.project_id WHERE gp.galaxy_id=$1
                ) SELECT d.discovery_id,d.caption,d.planet_id AS planetname,d.img_id,d.created_at,author.planet_name,author.user_icon,
                    shared.system_id,s.name AS system_name,shared.linked_at,(d.planet_id=$2) AS is_owner
                FROM shared JOIN public.discovery d ON d.discovery_id=shared.discovery_id
                LEFT JOIN public.planet author ON author.unique_planetname=d.planet_id LEFT JOIN public.galaxy_system s ON s.system_id=shared.system_id
                ORDER BY COALESCE(d.created_at,shared.linked_at) DESC,d.discovery_id DESC`, [id, req.user.unique_planetname]),
            galaxy.is_owner ? query(`SELECT gm.planet_id,p.planet_name,p.user_icon,gm.created_at FROM public.galaxy_member gm JOIN public.planet p ON p.unique_planetname=gm.planet_id WHERE gm.galaxy_id=$1 AND gm.status='requested' ORDER BY gm.created_at`, [id]) : Promise.resolve({ rows: [] }),
            galaxy.is_owner ? query(`SELECT gm.planet_id,p.planet_name,p.user_icon,gm.created_at FROM public.galaxy_member gm JOIN public.planet p ON p.unique_planetname=gm.planet_id WHERE gm.galaxy_id=$1 AND gm.status='invited' ORDER BY gm.created_at`, [id]) : Promise.resolve({ rows: [] })
        ]);
        res.json({ galaxy, systems: systems.rows, members: members.rows, projects: projects.rows, discoveries: discoveries.rows, requests: requests.rows, invitations: invitations.rows });
    } catch (error) {
        console.error('Could not load galaxy:', error);
        res.status(500).json({ message: 'Could not load this galaxy right now.' });
    }
};

exports.toggleFollow = async (req, res) => {
    const id = galaxyId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Enter a valid galaxy ID.' });
    const planetId = req.user.unique_planetname;
    try {
        const galaxy = await query('SELECT owner_id,is_public FROM public.galaxy WHERE galaxy_id=$1', [id]);
        if (!galaxy.rows.length || (!(galaxy.rows[0].is_public) && galaxy.rows[0].owner_id !== planetId)) {
            return res.status(404).json({ message: 'Galaxy not found.' });
        }
        const removed = await query('DELETE FROM public.galaxy_follow WHERE galaxy_id=$1 AND follower_id=$2 RETURNING galaxy_id', [id, planetId]);
        const following = !removed.rows.length;
        if (following) await query('INSERT INTO public.galaxy_follow(galaxy_id,follower_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [id, planetId]);
        res.json({ following });
    } catch (error) {
        console.error('Could not update galaxy follow:', error);
        res.status(500).json({ message: 'Could not update this galaxy follow right now.' });
    }
};

exports.manageOptions = async (req, res) => {
    try {
        const id = galaxyId(req.params.id);
        const term = String(req.query.q || '').trim();
        if (!id) return res.status(400).json({ message: 'Enter a valid galaxy ID.' });
        const owner = await query('SELECT 1 FROM public.galaxy WHERE galaxy_id=$1 AND owner_id=$2', [id, req.user.unique_planetname]);
        if (!owner.rows.length) return res.status(404).json({ message: 'Galaxy not found or you are not its owner.' });
        const [projects, discoveries, systems] = await Promise.all([
            query(`SELECT p.project_id,p.title,p.owner_id,gp.system_id,TRUE AS selected
                FROM public.galaxy_project gp JOIN public.project p ON p.project_id=gp.project_id
                WHERE gp.galaxy_id=$1 AND ($2='' OR p.title ILIKE $3 OR p.owner_id ILIKE $3)
                ORDER BY p.title LIMIT 100`, [id, term, `%${term}%`]),
            query(`SELECT d.discovery_id,d.caption,d.planet_id,gd.system_id,TRUE AS selected,FALSE AS included_by_project
                FROM public.galaxy_discovery gd JOIN public.discovery d ON d.discovery_id=gd.discovery_id
                WHERE gd.galaxy_id=$1 AND ($2='' OR d.caption ILIKE $3 OR d.planet_id ILIKE $3)
                UNION ALL
                SELECT d.discovery_id,d.caption,d.planet_id,gp.system_id,TRUE AS selected,TRUE AS included_by_project
                FROM public.galaxy_project gp JOIN public.project_discovery pd ON pd.project_id=gp.project_id
                JOIN public.discovery d ON d.discovery_id=pd.discovery_id
                WHERE gp.galaxy_id=$1 AND ($2='' OR d.caption ILIKE $3 OR d.planet_id ILIKE $3)
                  AND NOT EXISTS (SELECT 1 FROM public.galaxy_discovery gd WHERE gd.galaxy_id=gp.galaxy_id AND gd.discovery_id=d.discovery_id)
                ORDER BY caption LIMIT 200`, [id, term, `%${term}%`]),
            query('SELECT system_id,name FROM public.galaxy_system WHERE galaxy_id=$1 ORDER BY name', [id])
        ]);
        res.json({ projects: projects.rows, discoveries: discoveries.rows, systems: systems.rows });
    } catch (error) {
        console.error('Could not load galaxy content options:', error);
        res.status(500).json({ message: 'Could not load content options right now.' });
    }
};

exports.update = async (req, res) => {
    try {
        const id = galaxyId(req.params.id);
        const name = String(req.body.name || '').trim();
        const description = String(req.body.description || '').trim();
        const country = String(req.body.country || '').trim();
        const region = String(req.body.region || '').trim();
        const city = String(req.body.city || '').trim();
        if (!id) return res.status(400).json({ message: 'Enter a valid galaxy ID.' });
        if (!name || name.length > 120 || !country || country.length > 100 || region.length > 100 || city.length > 100 || description.length > 5000) return res.status(400).json({ message: 'Check the galaxy fields and try again.' });
        const ownership = await query('SELECT 1 FROM public.galaxy WHERE galaxy_id=$1 AND owner_id=$2', [id, req.user.unique_planetname]);
        if (!ownership.rows.length) return res.status(404).json({ message: 'Galaxy not found or you are not its owner.' });
        const icon = await saveGalaxyImage(req.files?.icon?.[0], id, 'icon');
        const cover = await saveGalaxyImage(req.files?.cover?.[0], id, 'cover');
        const result = await query(`UPDATE public.galaxy SET name=$1,description=$2,country=$3,region=$4,city=$5,is_public=$6,icon_id=COALESCE($7,icon_id),cover_id=COALESCE($8,cover_id),updated_at=NOW()
            WHERE galaxy_id=$9 AND owner_id=$10 RETURNING galaxy_id`, [name, description, country, region, city, req.body.is_public === true || req.body.is_public === 'true', icon, cover, id, req.user.unique_planetname]);
        if (!result.rows.length) return res.status(404).json({ message: 'Galaxy not found or you are not its owner.' });
        res.json({ message: 'Galaxy updated.' });
    } catch (error) {
        console.error('Could not update galaxy:', error);
        res.status(500).json({ message: 'Could not update this galaxy right now.' });
    }
};

exports.remove = async (req, res) => {
    try {
        const id = galaxyId(req.params.id);
        if (!id) return res.status(400).json({ message: 'Enter a valid galaxy ID.' });
        const result = await query('DELETE FROM public.galaxy WHERE galaxy_id=$1 AND owner_id=$2 RETURNING galaxy_id', [id, req.user.unique_planetname]);
        if (!result.rows.length) return res.status(404).json({ message: 'Galaxy not found or you are not its owner.' });
        res.json({ message: 'Galaxy deleted.' });
    } catch (error) {
        console.error('Could not delete galaxy:', error);
        res.status(500).json({ message: 'Could not delete this galaxy right now.' });
    }
};

exports.membership = async (req, res) => {
    try {
        const id = galaxyId(req.params.id);
        if (!id) return res.status(400).json({ message: 'Enter a valid galaxy ID.' });
        const galaxyResult = await query('SELECT owner_id,is_public FROM public.galaxy WHERE galaxy_id=$1', [id]);
        if (!galaxyResult.rows.length) return res.status(404).json({ message: 'Galaxy not found.' });
        const { owner_id: owner, is_public: isPublic } = galaxyResult.rows[0];
        const planet = req.user.unique_planetname;
        const action = String(req.body.action || '');
        if (action === 'request') {
            if (!isPublic) return res.status(403).json({ message: 'Only public galaxies accept join requests.' });
            if (owner === planet) return res.status(400).json({ message: 'You already own this galaxy.' });
            const result = await query(`INSERT INTO public.galaxy_member(galaxy_id,planet_id,status) VALUES($1,$2,'requested') ON CONFLICT DO NOTHING RETURNING planet_id`, [id, planet]);
            if (!result.rows.length) return res.status(409).json({ message: 'You already have an invitation, request, or membership.' });
        } else if (action === 'invite') {
            if (owner !== planet) return res.status(403).json({ message: 'Only the galaxy owner can invite planets.' });
            const target = String(req.body.planetname || '').trim();
            if (!target || target === owner) return res.status(400).json({ message: 'Enter another planet name.' });
            if (!(await query('SELECT 1 FROM public.planet WHERE unique_planetname=$1', [target])).rows.length) return res.status(404).json({ message: 'Planet not found.' });
            const result = await query(`INSERT INTO public.galaxy_member(galaxy_id,planet_id,status) VALUES($1,$2,'invited') ON CONFLICT DO NOTHING RETURNING planet_id`, [id, target]);
            if (!result.rows.length) return res.status(409).json({ message: 'That planet already has an invitation, request, or membership.' });
        } else if (action === 'accept') {
            const result = await query(`UPDATE public.galaxy_member SET status='accepted',created_at=NOW() WHERE galaxy_id=$1 AND planet_id=$2 AND status='invited' RETURNING planet_id`, [id, planet]);
            if (!result.rows.length) return res.status(404).json({ message: 'Invitation not found.' });
        } else if (action === 'approve') {
            if (owner !== planet) return res.status(403).json({ message: 'Only the galaxy owner can approve requests.' });
            const target = String(req.body.planetname || '').trim();
            const result = await query(`UPDATE public.galaxy_member SET status='accepted',created_at=NOW() WHERE galaxy_id=$1 AND planet_id=$2 AND status='requested' RETURNING planet_id`, [id, target]);
            if (!result.rows.length) return res.status(404).json({ message: 'Join request not found.' });
        } else if (action === 'decline') {
            const target = owner === planet && req.body.planetname ? String(req.body.planetname).trim() : planet;
            if (target !== planet && owner !== planet) return res.status(403).json({ message: 'You cannot decline this membership request.' });
            await query(`DELETE FROM public.galaxy_member WHERE galaxy_id=$1 AND planet_id=$2 AND status IN ('requested','invited')`, [id, target]);
        } else if (action === 'remove') {
            const target = String(req.body.planetname || planet).trim();
            if (target !== planet && owner !== planet) return res.status(403).json({ message: 'Only the owner can remove another member.' });
            if (target === owner) return res.status(400).json({ message: 'The owner cannot leave their own galaxy.' });
            await query(`DELETE FROM public.galaxy_member WHERE galaxy_id=$1 AND planet_id=$2 AND status='accepted'`, [id, target]);
        } else return res.status(400).json({ message: 'Choose a valid membership action.' });
        res.json({ message: 'Galaxy membership updated.' });
    } catch (error) {
        console.error('Could not update galaxy membership:', error);
        res.status(500).json({ message: 'Could not update galaxy membership right now.' });
    }
};

exports.createSystem = async (req, res) => {
    try {
        const id = galaxyId(req.params.id);
        const name = String(req.body.name || '').trim();
        const description = String(req.body.description || '').trim();
        const color = Number(req.body.color_index || 1);
        if (!id || !name || name.length > 120 || description.length > 3000 || !Number.isInteger(color) || color < 1 || color > 10) return res.status(400).json({ message: 'Enter a system name, description, and one of the 10 available colors.' });
        const result = await query(`INSERT INTO public.galaxy_system(galaxy_id,name,description,color_index)
            SELECT galaxy_id,$1,$2,$3 FROM public.galaxy WHERE galaxy_id=$4 AND owner_id=$5 RETURNING system_id`, [name, description, color, id, req.user.unique_planetname]);
        if (!result.rows.length) return res.status(404).json({ message: 'Galaxy not found or you are not its owner.' });
        res.status(201).json({ system_id: result.rows[0].system_id, message: 'System created.' });
    } catch (error) {
        console.error('Could not create system:', error);
        res.status(500).json({ message: 'Could not create this system right now.' });
    }
};

exports.updateSystem = async (req, res) => {
    try {
        const galaxy = galaxyId(req.params.id);
        const system = systemId(req.params.systemId);
        const name = String(req.body.name || '').trim();
        const description = String(req.body.description || '').trim();
        const color = Number(req.body.color_index);
        if (!galaxy || !system || !name || name.length > 120 || description.length > 3000 || !Number.isInteger(color) || color < 1 || color > 10) return res.status(400).json({ message: 'Check the system fields and try again.' });
        const result = await query(`UPDATE public.galaxy_system s SET name=$1,description=$2,color_index=$3
            FROM public.galaxy g WHERE s.system_id=$4 AND s.galaxy_id=$5 AND g.galaxy_id=s.galaxy_id AND g.owner_id=$6 RETURNING s.system_id`, [name, description, color, system, galaxy, req.user.unique_planetname]);
        if (!result.rows.length) return res.status(404).json({ message: 'System not found or you are not the galaxy owner.' });
        res.json({ message: 'System updated.' });
    } catch (error) {
        console.error('Could not update system:', error);
        res.status(500).json({ message: 'Could not update this system right now.' });
    }
};

exports.removeSystem = async (req, res) => {
    const client = await pool.connect();
    try {
        const galaxy = galaxyId(req.params.id);
        const system = systemId(req.params.systemId);
        if (!galaxy || !system) return res.status(400).json({ message: 'Enter a valid system.' });
        await client.query('BEGIN');
        const owner = await client.query('SELECT 1 FROM public.galaxy WHERE galaxy_id=$1 AND owner_id=$2 FOR UPDATE', [galaxy, req.user.unique_planetname]);
        if (!owner.rows.length) { await client.query('ROLLBACK'); return res.status(404).json({ message: 'Galaxy not found or you are not its owner.' }); }
        await client.query('UPDATE public.galaxy_project SET system_id=NULL WHERE galaxy_id=$1 AND system_id=$2', [galaxy, system]);
        await client.query('UPDATE public.galaxy_discovery SET system_id=NULL WHERE galaxy_id=$1 AND system_id=$2', [galaxy, system]);
        const removed = await client.query('DELETE FROM public.galaxy_system WHERE galaxy_id=$1 AND system_id=$2 RETURNING system_id', [galaxy, system]);
        if (!removed.rows.length) { await client.query('ROLLBACK'); return res.status(404).json({ message: 'System not found.' }); }
        await client.query('COMMIT');
        res.json({ message: 'System removed; its projects and discoveries remain in the galaxy.' });
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        console.error('Could not remove system:', error);
        res.status(500).json({ message: 'Could not remove this system right now.' });
    } finally { client.release(); }
};

exports.setMemberSystems = async (req, res) => {
    const client = await pool.connect();
    try {
        const galaxy = galaxyId(req.params.id);
        const target = String(req.params.planetname || '').trim();
        const ids = [...new Set((Array.isArray(req.body.system_ids) ? req.body.system_ids : []).map(idValue))];
        if (!galaxy || !target || ids.some(value => !value)) return res.status(400).json({ message: 'Choose valid systems.' });
        await client.query('BEGIN');
        const access = await client.query(`SELECT 1 FROM public.galaxy g WHERE g.galaxy_id=$1 AND g.owner_id=$2
            AND (g.owner_id=$3 OR EXISTS(SELECT 1 FROM public.galaxy_member m WHERE m.galaxy_id=g.galaxy_id AND m.planet_id=$3 AND m.status='accepted'))`, [galaxy, req.user.unique_planetname, target]);
        if (!access.rows.length) { await client.query('ROLLBACK'); return res.status(403).json({ message: 'Only the owner can set systems for an accepted galaxy member.' }); }
        if (ids.length) {
            const valid = await client.query('SELECT system_id FROM public.galaxy_system WHERE galaxy_id=$1 AND system_id=ANY($2::bigint[])', [galaxy, ids]);
            if (valid.rows.length !== ids.length) { await client.query('ROLLBACK'); return res.status(400).json({ message: 'A selected system is not part of this galaxy.' }); }
        }
        await client.query('DELETE FROM public.galaxy_system_member WHERE galaxy_id=$1 AND planet_id=$2', [galaxy, target]);
        for (const system of ids) await client.query('INSERT INTO public.galaxy_system_member(galaxy_id,system_id,planet_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING', [galaxy, system, target]);
        await client.query('COMMIT');
        res.json({ message: 'Member systems updated.' });
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        console.error('Could not set member systems:', error);
        res.status(500).json({ message: 'Could not update the member systems right now.' });
    } finally { client.release(); }
};

exports.syncContent = async (req, res) => {
    const client = await pool.connect();
    try {
        const galaxy = galaxyId(req.params.id);
        const projects = parseSelections(req.body.projects, 'projects');
        const discoveries = parseSelections(req.body.discoveries, 'discoveries');
        if (!galaxy) return res.status(400).json({ message: 'Enter a valid galaxy ID.' });
        await client.query('BEGIN');
        const owner = await client.query('SELECT 1 FROM public.galaxy WHERE galaxy_id=$1 AND owner_id=$2 FOR UPDATE', [galaxy, req.user.unique_planetname]);
        if (!owner.rows.length) { await client.query('ROLLBACK'); return res.status(404).json({ message: 'Galaxy not found or you are not its owner.' }); }
        const systemIds = [...new Set([...projects, ...discoveries].map(item => item.system_id).filter(Boolean))];
        if (systemIds.length) {
            const valid = await client.query('SELECT system_id FROM public.galaxy_system WHERE galaxy_id=$1 AND system_id=ANY($2::bigint[])', [galaxy, systemIds]);
            if (valid.rows.length !== systemIds.length) { await client.query('ROLLBACK'); return res.status(400).json({ message: 'Every selected system must belong to this galaxy.' }); }
        }
        const projectIds = [...new Set(projects.map(item => item.id))];
        const discoveryIds = [...new Set(discoveries.map(item => item.id))];
        const currentProjects = await client.query('SELECT project_id FROM public.galaxy_project WHERE galaxy_id=$1', [galaxy]);
        const currentDiscoveries = await client.query('SELECT discovery_id FROM public.galaxy_discovery WHERE galaxy_id=$1', [galaxy]);
        const currentProjectIds = currentProjects.rows.map(row => Number(row.project_id));
        const currentDiscoveryIds = currentDiscoveries.rows.map(row => Number(row.discovery_id));
        if (projectIds.some(value => !currentProjectIds.includes(value)) || discoveryIds.some(value => !currentDiscoveryIds.includes(value))) {
            await client.query('ROLLBACK'); return res.status(403).json({ message: 'Only content owners can allow a project or discovery into this galaxy.' });
        }
        for (const id of currentProjectIds.filter(value => !projectIds.includes(value))) await client.query('DELETE FROM public.galaxy_project WHERE galaxy_id=$1 AND project_id=$2', [galaxy,id]);
        for (const id of currentDiscoveryIds.filter(value => !discoveryIds.includes(value))) await client.query('DELETE FROM public.galaxy_discovery WHERE galaxy_id=$1 AND discovery_id=$2', [galaxy,id]);
        for (const item of projects) await client.query('UPDATE public.galaxy_project SET system_id=$3 WHERE galaxy_id=$1 AND project_id=$2', [galaxy,item.id,item.system_id]);
        for (const item of discoveries) await client.query('UPDATE public.galaxy_discovery SET system_id=$3 WHERE galaxy_id=$1 AND discovery_id=$2', [galaxy,item.id,item.system_id]);
        await client.query('COMMIT');
        res.json({ message: 'Galaxy content updated.' });
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        if (error.status) return res.status(error.status).json({ message: error.message });
        console.error('Could not sync galaxy content:', error);
        res.status(500).json({ message: 'Could not update this galaxy content right now.' });
    } finally { client.release(); }
};

exports.getSystem = async (req, res) => {
    try {
        const galaxy = galaxyId(req.params.id);
        const system = systemId(req.params.systemId);
        const planet = String(req.query.planet || '').trim();
        if (!galaxy || !system) return res.status(400).json({ message: 'Enter a valid system.' });
        if (!(await canViewGalaxy(galaxy, req.user.unique_planetname))) return res.status(404).json({ message: 'System not found.' });
        const result = await query(`SELECT s.*,g.name AS galaxy_name,g.owner_id AS galaxy_owner_id,g.is_public,
                p.planet_name AS owner_name,
                EXISTS(SELECT 1 FROM public.galaxy_member gm WHERE gm.galaxy_id=g.galaxy_id AND gm.planet_id=$3 AND gm.status='accepted') AS is_member
            FROM public.galaxy_system s JOIN public.galaxy g ON g.galaxy_id=s.galaxy_id JOIN public.planet p ON p.unique_planetname=g.owner_id
            WHERE s.system_id=$2 AND s.galaxy_id=$1`, [galaxy, system, req.user.unique_planetname]);
        if (!result.rows.length) return res.status(404).json({ message: 'System not found.' });
        const [members, projects, discoveries] = await Promise.all([
            query(`SELECT p.unique_planetname AS planet_id,p.planet_name,p.user_icon,
                    (SELECT COUNT(*)::int FROM public.galaxy_discovery gd JOIN public.discovery d ON d.discovery_id=gd.discovery_id WHERE gd.system_id=$1 AND d.planet_id=p.unique_planetname) AS discovery_count
                FROM public.galaxy_system_member sm JOIN public.galaxy_member gm ON gm.galaxy_id=sm.galaxy_id AND gm.planet_id=sm.planet_id
                JOIN public.planet p ON p.unique_planetname=sm.planet_id WHERE sm.system_id=$1 AND gm.status='accepted' ORDER BY p.planet_name`, [system]),
            query(`SELECT p.project_id,p.title,p.description,p.icon_id,p.cover_id,p.owner_id,owner.planet_name AS owner_name,
                (p.owner_id=$2 OR EXISTS(SELECT 1 FROM public.project_member pm WHERE pm.project_id=p.project_id AND pm.planet_id=$2 AND pm.status='accepted')) AS can_edit
                FROM public.galaxy_project gp JOIN public.project p ON p.project_id=gp.project_id JOIN public.planet owner ON owner.unique_planetname=p.owner_id
                WHERE gp.galaxy_id=$1 AND gp.system_id=$3 AND ($4='' OR (
                    EXISTS(SELECT 1 FROM public.galaxy_system_member sm JOIN public.galaxy_member gm ON gm.galaxy_id=sm.galaxy_id AND gm.planet_id=sm.planet_id
                        WHERE sm.system_id=$3 AND sm.planet_id=$4 AND gm.status='accepted')
                    AND (p.owner_id=$4 OR EXISTS(SELECT 1 FROM public.project_member pm WHERE pm.project_id=p.project_id AND pm.planet_id=$4 AND pm.status='accepted'))
                )) ORDER BY gp.linked_at DESC`, [galaxy, req.user.unique_planetname, system, planet]),
            query(`WITH shared AS (
                    SELECT gd.discovery_id,gd.system_id,gd.linked_at FROM public.galaxy_discovery gd WHERE gd.galaxy_id=$1
                    UNION
                    SELECT pd.discovery_id,gp.system_id,gp.linked_at FROM public.galaxy_project gp JOIN public.project_discovery pd ON pd.project_id=gp.project_id WHERE gp.galaxy_id=$1
                ) SELECT d.discovery_id,d.caption,d.planet_id AS planetname,d.img_id,d.created_at,p.planet_name,p.user_icon,
                (d.planet_id=$2) AS is_owner FROM shared JOIN public.discovery d ON d.discovery_id=shared.discovery_id
                LEFT JOIN public.planet p ON p.unique_planetname=d.planet_id WHERE shared.system_id=$3 AND ($4='' OR d.planet_id=$4)
                ORDER BY COALESCE(d.created_at,shared.linked_at) DESC,d.discovery_id DESC`, [galaxy, req.user.unique_planetname, system, planet])
        ]);
        res.json({ system: result.rows[0], members: members.rows, projects: projects.rows, discoveries: discoveries.rows });
    } catch (error) {
        console.error('Could not load galaxy system:', error);
        res.status(500).json({ message: 'Could not load this system right now.' });
    }
};
