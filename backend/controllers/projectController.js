const fs = require('fs/promises');
const path = require('path');
const sharp = require('sharp');
const { query, pool } = require('../database');

const imageDirectory = path.join(__dirname, '../../images/projects');
const projectSelect = `SELECT p.project_id, p.owner_id, p.title, p.description, p.icon_id, p.cover_id,
    p.created_at, p.updated_at, owner.planet_name AS owner_name, owner.user_icon AS owner_icon,
    COALESCE(p.owner_id = $1 OR EXISTS (
        SELECT 1 FROM public.project_member m WHERE m.project_id = p.project_id
        AND m.planet_id = $1 AND m.status = 'accepted'
    ), FALSE) AS can_edit,
    (p.owner_id = $1) AS is_owner,
    EXISTS(SELECT 1 FROM public.project_follow pf WHERE pf.project_id=p.project_id AND pf.follower_id=$1) AS is_following,
    (SELECT COUNT(*)::int FROM public.project_member m WHERE m.project_id = p.project_id AND m.status = 'accepted') + 1 AS member_count
    FROM public.project p JOIN public.planet owner ON owner.unique_planetname = p.owner_id`;

async function canEdit(projectId, user) {
    const result = await query(`SELECT 1 FROM public.project p WHERE p.project_id = $1 AND
        (p.owner_id = $2 OR EXISTS (SELECT 1 FROM public.project_member m WHERE m.project_id = p.project_id AND m.planet_id = $2 AND m.status = 'accepted'))`,
    [projectId, user.unique_planetname]);
    return result.rows.length > 0;
}

function parseGalaxySelections(value) {
    if (value === undefined || value === null || value === '') return [];
    let selections = value;
    if (typeof selections === 'string') {
        try { selections = JSON.parse(selections); } catch { throw Object.assign(new Error('Choose valid galaxies.'), { status: 400 }); }
    }
    if (!Array.isArray(selections)) throw Object.assign(new Error('Choose valid galaxies.'), { status: 400 });
    const unique = new Map();
    for (const selection of selections) {
        const galaxyId = Number(selection?.galaxy_id);
        const systemId = selection?.system_id ? Number(selection.system_id) : null;
        if (!Number.isSafeInteger(galaxyId) || galaxyId < 1 || (selection?.system_id && (!Number.isSafeInteger(systemId) || systemId < 1))) throw Object.assign(new Error('Choose valid galaxies and systems.'), { status: 400 });
        unique.set(`${galaxyId}:${systemId || ''}`, { galaxy_id: galaxyId, system_id: systemId });
    }
    return [...unique.values()];
}

async function syncProjectGalaxies(client, projectIdValue, planetId, value, admin = false) {
    const ownership = await client.query('SELECT owner_id FROM public.project WHERE project_id=$1', [projectIdValue]);
    if (!ownership.rows.length || (!admin && ownership.rows[0].owner_id !== planetId)) return;
    const selections = parseGalaxySelections(value);
    if (selections.length) {
        const ids = [...new Set(selections.map(item => item.galaxy_id))];
        const allowed = await client.query(`SELECT g.galaxy_id FROM public.galaxy g WHERE g.galaxy_id=ANY($1::bigint[])
            AND (g.owner_id=$2 OR EXISTS(SELECT 1 FROM public.galaxy_member gm WHERE gm.galaxy_id=g.galaxy_id AND gm.planet_id=$2 AND gm.status='accepted'))`, [ids, planetId]);
        if (allowed.rows.length !== ids.length) throw Object.assign(new Error('You can only add projects to galaxies you belong to.'), { status: 403 });
        for (const selection of selections) {
            if (!selection.system_id) continue;
            const systemAccess = await client.query(`SELECT 1 FROM public.galaxy_system s JOIN public.galaxy g ON g.galaxy_id=s.galaxy_id
                WHERE s.system_id=$1 AND s.galaxy_id=$2 AND (g.owner_id=$3 OR EXISTS(SELECT 1 FROM public.galaxy_system_member sm WHERE sm.system_id=s.system_id AND sm.planet_id=$3))`, [selection.system_id, selection.galaxy_id, planetId]);
            if (!systemAccess.rows.length) throw Object.assign(new Error('You can only choose systems you belong to.'), { status: 403 });
        }
    }
    if (admin) await client.query('DELETE FROM public.galaxy_project WHERE project_id=$1', [projectIdValue]);
    else await client.query(`DELETE FROM public.galaxy_project gp USING public.galaxy g WHERE gp.galaxy_id=g.galaxy_id AND gp.project_id=$1
        AND (g.owner_id=$2 OR EXISTS(SELECT 1 FROM public.galaxy_member gm WHERE gm.galaxy_id=g.galaxy_id AND gm.planet_id=$2 AND gm.status='accepted'))`, [projectIdValue, planetId]);
    for (const selection of selections) await client.query('INSERT INTO public.galaxy_project(galaxy_id,project_id,system_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING', [selection.galaxy_id, projectIdValue, selection.system_id]);
}

function projectId(value) {
    const parsed = Number.parseInt(value, 10);
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

async function saveImage(file, projectIdValue, kind) {
    if (!file) return null;
    const buffer = await sharp(file.buffer).rotate().resize(kind === 'cover' ? 1600 : 512, kind === 'cover' ? 700 : 512, { fit: kind === 'cover' ? 'cover' : 'contain' }).png().toBuffer();
    await fs.mkdir(imageDirectory, { recursive: true });
    const filename = `${projectIdValue}-${kind}.png`;
    await fs.writeFile(path.join(imageDirectory, filename), buffer);
    return filename;
}

async function getProject(projectIdValue, userId) {
    const result = await query(`${projectSelect} WHERE p.project_id = $2`, [userId, projectIdValue]);
    if (!result.rows[0]) return null;
    const associations = await query(`SELECT gp.galaxy_id,gp.system_id FROM public.galaxy_project gp JOIN public.galaxy g ON g.galaxy_id=gp.galaxy_id
        WHERE gp.project_id=$1 AND (g.is_public=TRUE OR g.owner_id=$2 OR EXISTS(SELECT 1 FROM public.galaxy_member gm WHERE gm.galaxy_id=g.galaxy_id AND gm.planet_id=$2 AND gm.status='accepted'))
        ORDER BY gp.galaxy_id,gp.system_id NULLS FIRST`, [projectIdValue, userId]);
    return { ...result.rows[0], galaxy_selections: associations.rows };
}

exports.list = async (req, res) => {
    try {
        const term = String(req.query.q || '').trim();
        const result = await query(`${projectSelect}
            WHERE ($2 = '' OR p.title ILIKE $3 OR p.description ILIKE $3 OR p.owner_id ILIKE $3)
            ORDER BY EXISTS(SELECT 1 FROM public.planet_follow f WHERE f.follower_id=$1 AND f.followed_id=p.owner_id) DESC,
                p.created_at DESC LIMIT 100`, [req.user.unique_planetname, term, `%${term}%`]);
        res.json({ projects: result.rows });
    } catch (error) {
        console.error('Could not list projects:', error);
        res.status(500).json({ message: 'Could not load projects right now.' });
    }
};

exports.mine = async (req, res) => {
    try {
        const term = String(req.query.q || '').trim();
        const [result, invitations, requests] = await Promise.all([query(`${projectSelect} WHERE (p.owner_id = $2 OR EXISTS (
            SELECT 1 FROM public.project_member m WHERE m.project_id = p.project_id AND m.planet_id = $2 AND m.status = 'accepted'
        )) AND ($3 = '' OR p.title ILIKE $4 OR p.description ILIKE $4 OR p.owner_id ILIKE $4)
        ORDER BY p.updated_at DESC`, [req.user.unique_planetname, req.user.unique_planetname, term, `%${term}%`]),
        query(`${projectSelect} JOIN public.project_member invitation ON invitation.project_id = p.project_id
            WHERE invitation.planet_id = $2 AND invitation.status = 'invited' ORDER BY invitation.created_at DESC`,
            [req.user.unique_planetname, req.user.unique_planetname]),
        query(`SELECT p.project_id, p.title, p.icon_id, p.cover_id, p.owner_id, owner.planet_name AS owner_name, m.created_at
            FROM public.project_member m JOIN public.project p ON p.project_id = m.project_id
            JOIN public.planet owner ON owner.unique_planetname = p.owner_id
            WHERE m.planet_id = $1 AND m.status = 'requested' ORDER BY m.created_at DESC`, [req.user.unique_planetname])]);
        res.json({ projects: result.rows, invitations: invitations.rows, requests: requests.rows });
    } catch (error) {
        console.error("Could not list the user's projects:", error);
        res.status(500).json({ message: 'Could not load your projects right now.' });
    }
};

exports.get = async (req, res) => {
    try {
        const id = projectId(req.params.id);
        if (!id) return res.status(400).json({ message: 'Enter a valid project ID.' });
        const project = await getProject(id, req.user.unique_planetname);
        if (!project) return res.status(404).json({ message: 'Project not found.' });
        const [members, discoveries, requests] = await Promise.all([
            query(`SELECT m.planet_id, p.planet_name, p.user_icon, m.status, m.created_at
                FROM public.project_member m JOIN public.planet p ON p.unique_planetname = m.planet_id
                WHERE m.project_id = $1 AND (m.status = 'accepted' OR m.planet_id = $2 OR $3)
                ORDER BY CASE WHEN m.status = 'accepted' THEN 0 ELSE 1 END, p.planet_name`,
                [id, req.user.unique_planetname, project.is_owner]),
            query(`SELECT d.discovery_id, d.caption, d.planet_id AS planetname, p.planet_name, p.user_icon, d.img_id, d.created_at,
                       COALESCE(d.planet_id = $2, FALSE) AS is_owner
                FROM public.project_discovery pd JOIN public.discovery d ON d.discovery_id = pd.discovery_id
                LEFT JOIN public.planet p ON p.unique_planetname = d.planet_id WHERE pd.project_id = $1
                ORDER BY d.created_at DESC, d.discovery_id DESC`, [id, req.user.unique_planetname]),
            project.is_owner ? query(`SELECT m.planet_id, p.planet_name, m.created_at FROM public.project_member m
                JOIN public.planet p ON p.unique_planetname = m.planet_id WHERE m.project_id = $1 AND m.status = 'requested' ORDER BY m.created_at`, [id]) : Promise.resolve({ rows: [] })
        ]);
        res.json({ project, members: members.rows, discoveries: discoveries.rows, requests: requests.rows });
    } catch (error) {
        console.error('Could not load project:', error);
        res.status(500).json({ message: 'Could not load this project right now.' });
    }
};

exports.follow = async (req, res) => {
    const id = projectId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Enter a valid project ID.' });
    const planetId = req.user.unique_planetname;
    try {
        const project = await query('SELECT owner_id FROM public.project WHERE project_id=$1', [id]);
        if (!project.rows.length) return res.status(404).json({ message: 'Project not found.' });
        if (project.rows[0].owner_id === planetId) return res.status(400).json({ message: 'You cannot follow your own project.' });
        const removed = await query('DELETE FROM public.project_follow WHERE project_id=$1 AND follower_id=$2 RETURNING project_id', [id, planetId]);
        const following = removed.rows.length === 0;
        if (following) await query('INSERT INTO public.project_follow(project_id,follower_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [id, planetId]);
        res.json({ following });
    } catch (error) {
        console.error('Project follow update failed:', error);
        res.status(500).json({ message: 'Could not update project follow right now.' });
    }
};

exports.create = async (req, res) => {
    let client;
    try {
        const title = String(req.body.title || '').trim();
        const description = String(req.body.description || '').trim();
        if (!title || title.length > 120 || description.length > 5000) return res.status(400).json({ message: 'Enter a title (up to 120 characters) and description (up to 5,000 characters).' });
        client = await pool.connect();
        await client.query('BEGIN');
        const created = await client.query(`INSERT INTO public.project (owner_id, title, description) VALUES ($1, $2, $3) RETURNING project_id`, [req.user.unique_planetname, title, description]);
        const id = created.rows[0].project_id;
        const icon = await saveImage(req.files?.icon?.[0], id, 'icon');
        const cover = await saveImage(req.files?.cover?.[0], id, 'cover');
        await client.query('UPDATE public.project SET icon_id = $1, cover_id = $2 WHERE project_id = $3', [icon, cover, id]);
        await syncProjectGalaxies(client, id, req.user.unique_planetname, req.body.galaxy_selections);
        await client.query(`INSERT INTO public.app_notification(recipient_id,actor_id,notification_type,project_id)
            SELECT recipient_id,$1,'project_post',$2 FROM (
                SELECT follower_id AS recipient_id FROM public.planet_follow WHERE followed_id=$1
                UNION SELECT gf.follower_id FROM public.galaxy_project gp JOIN public.galaxy_follow gf ON gf.galaxy_id=gp.galaxy_id WHERE gp.project_id=$2
            ) followers WHERE recipient_id<>$1`, [req.user.unique_planetname, id]);
        await client.query('COMMIT');
        res.status(201).json({ project: await getProject(id, req.user.unique_planetname) });
    } catch (error) {
        if (client) await client.query('ROLLBACK').catch(() => {});
        console.error('Could not create project:', error);
        if (error.status) return res.status(error.status).json({ message: error.message });
        if (error.code === '23503') return res.status(400).json({ message: 'One of those discoveries could not be found.' });
        res.status(500).json({ message: 'Could not create this project right now.' });
    } finally { client?.release(); }
};

exports.update = async (req, res) => {
    let client;
    try {
        const id = projectId(req.params.id);
        const title = String(req.body.title || '').trim();
        const description = String(req.body.description || '').trim();
        if (!id) return res.status(400).json({ message: 'Enter a valid project ID.' });
        if (!title || title.length > 120 || description.length > 5000) return res.status(400).json({ message: 'Enter a title (up to 120 characters) and description (up to 5,000 characters).' });
        const project = await getProject(id, req.user.unique_planetname);
        if (!project) return res.status(404).json({ message: 'Project not found.' });
        if (!project.can_edit) return res.status(403).json({ message: 'Only project members can edit this project.' });
        const icon = await saveImage(req.files?.icon?.[0], id, 'icon');
        const cover = await saveImage(req.files?.cover?.[0], id, 'cover');
        client = await pool.connect(); await client.query('BEGIN');
        await client.query(`UPDATE public.project SET title = $1, description = $2, icon_id = COALESCE($3, icon_id), cover_id = COALESCE($4, cover_id), updated_at = NOW() WHERE project_id = $5`, [title, description, icon, cover, id]);
        await syncProjectGalaxies(client, id, req.user.unique_planetname, req.body.galaxy_selections);
        await client.query('COMMIT');
        res.json({ project: await getProject(id, req.user.unique_planetname) });
    } catch (error) {
        if (client) await client.query('ROLLBACK').catch(() => {});
        console.error('Could not update project:', error);
        if (error.status) return res.status(error.status).json({ message: error.message });
        if (error.code === '23503') return res.status(400).json({ message: 'One of those discoveries could not be found.' });
        res.status(500).json({ message: 'Could not update this project right now.' });
    } finally { client?.release(); }
};

exports.remove = async (req, res) => {
    try {
        const id = projectId(req.params.id);
        if (!id) return res.status(400).json({ message: 'Enter a valid project ID.' });
        const result = await query('DELETE FROM public.project WHERE project_id = $1 AND owner_id = $2 RETURNING project_id', [id, req.user.unique_planetname]);
        if (!result.rows.length) return res.status(404).json({ message: 'Project not found or you are not its owner.' });
        await Promise.all(['icon', 'cover'].map(kind => fs.unlink(path.join(imageDirectory, `${id}-${kind}.png`)).catch(() => {})));
        res.json({ message: 'Project deleted.' });
    } catch (error) { console.error('Could not delete project:', error); res.status(500).json({ message: 'Could not delete this project right now.' }); }
};

exports.membership = async (req, res) => {
    try {
        const id = projectId(req.params.id);
        if (!id) return res.status(400).json({ message: 'Enter a valid project ID.' });
        const result = await query('SELECT owner_id FROM public.project WHERE project_id = $1', [id]);
        if (!result.rows.length) return res.status(404).json({ message: 'Project not found.' });
        const owner = result.rows[0].owner_id;
        const planetId = req.user.unique_planetname;
        const action = req.body.action;
        if (action === 'request') {
            if (owner === planetId) return res.status(400).json({ message: 'You already own this project.' });
            const requested = await query(`INSERT INTO public.project_member (project_id, planet_id, status) VALUES ($1, $2, 'requested') ON CONFLICT (project_id, planet_id) DO NOTHING RETURNING planet_id`, [id, planetId]);
            if (!requested.rows.length) return res.status(409).json({ message: 'You already have a membership or invitation for this project.' });
        } else if (action === 'invite') {
            if (owner !== planetId) return res.status(403).json({ message: 'Only the owner can invite collaborators.' });
            const invited = String(req.body.planetname || '').trim();
            if (!invited || invited === owner) return res.status(400).json({ message: 'Enter another planet name to invite.' });
            const userExists = await query('SELECT 1 FROM public.planet WHERE unique_planetname = $1', [invited]);
            if (!userExists.rows.length) return res.status(404).json({ message: 'Planet not found.' });
            const invitation = await query(`INSERT INTO public.project_member (project_id, planet_id, status) VALUES ($1, $2, 'invited') ON CONFLICT (project_id, planet_id) DO NOTHING RETURNING planet_id`, [id, invited]);
            if (!invitation.rows.length) return res.status(409).json({ message: 'That planet already has a request, invitation, or membership.' });
        } else if (action === 'accept') {
            const changed = await query(`UPDATE public.project_member SET status = 'accepted' WHERE project_id = $1 AND planet_id = $2 AND status = 'invited' RETURNING planet_id`, [id, planetId]);
            if (!changed.rows.length) return res.status(404).json({ message: 'Invitation not found.' });
        } else if (action === 'approve') {
            if (owner !== planetId) return res.status(403).json({ message: 'Only the owner can approve join requests.' });
            const requested = String(req.body.planetname || '').trim();
            const changed = await query(`UPDATE public.project_member SET status = 'accepted' WHERE project_id = $1 AND planet_id = $2 AND status = 'requested' RETURNING planet_id`, [id, requested]);
            if (!changed.rows.length) return res.status(404).json({ message: 'Join request not found.' });
        } else if (action === 'decline') {
            const target = owner === planetId && req.body.planetname ? String(req.body.planetname) : planetId;
            const permitted = target === planetId || owner === planetId;
            if (!permitted) return res.status(403).json({ message: 'You cannot decline that request.' });
            await query(`DELETE FROM public.project_member WHERE project_id = $1 AND planet_id = $2 AND status IN ('invited', 'requested')`, [id, target]);
        } else if (action === 'remove') {
            const target = String(req.body.planetname || planetId);
            if (target !== planetId && owner !== planetId) return res.status(403).json({ message: 'Only the owner can remove another member.' });
            if (target === owner) return res.status(400).json({ message: 'The owner cannot leave without transferring ownership.' });
            await query(`DELETE FROM public.project_member WHERE project_id = $1 AND planet_id = $2 AND status = 'accepted'`, [id, target]);
        } else return res.status(400).json({ message: 'Choose a valid membership action.' });
        res.json({ message: 'Membership updated.' });
    } catch (error) { console.error('Could not update project membership:', error); res.status(500).json({ message: 'Could not update project membership right now.' }); }
};

exports.adminList = async (req, res) => {
    try { const result = await query(`SELECT base.*, COALESCE((SELECT json_agg(json_build_object('galaxy_id',gp.galaxy_id,'system_id',gp.system_id) ORDER BY gp.galaxy_id,gp.system_id NULLS FIRST) FROM public.galaxy_project gp WHERE gp.project_id=base.project_id),'[]'::json) AS galaxy_selections FROM (${projectSelect}) base ORDER BY base.created_at DESC`, [req.user.unique_planetname]); res.json({ projects: result.rows }); }
    catch (error) { console.error('Could not list projects for admin:', error); res.status(500).json({ message: 'Could not load projects.' }); }
};

exports.adminGalaxyOptions = async (req, res) => {
    try {
        const planetId = String(req.params.planetname || '').trim();
        const term = String(req.query.q || '').trim();
        const planet = await query('SELECT 1 FROM public.planet WHERE unique_planetname=$1', [planetId]);
        if (!planet.rows.length) return res.status(404).json({ message: 'Owner planet not found.' });
        const rows = await query(`SELECT g.galaxy_id,g.name,g.owner_id FROM public.galaxy g
            WHERE (g.owner_id=$1 OR EXISTS(SELECT 1 FROM public.galaxy_member m WHERE m.galaxy_id=g.galaxy_id AND m.planet_id=$1 AND m.status='accepted'))
            AND ($2='' OR g.name ILIKE $3) ORDER BY g.name`, [planetId,term,`%${term}%`]);
        const galaxies = await Promise.all(rows.rows.map(async galaxy => {
            const systems = await query(`SELECT s.system_id,s.name,s.color_index FROM public.galaxy_system s
                WHERE s.galaxy_id=$1 AND ($2 OR EXISTS(SELECT 1 FROM public.galaxy_system_member sm WHERE sm.system_id=s.system_id AND sm.planet_id=$3)) ORDER BY s.name`,
                [galaxy.galaxy_id,galaxy.owner_id===planetId,planetId]);
            return {...galaxy,systems:systems.rows};
        }));
        res.json({galaxies});
    } catch (error) { console.error('Could not load owner planet galaxies for administration:',error); res.status(500).json({message:'Could not load galaxies for this planet.'}); }
};

exports.adminCreate = async (req, res) => {
    let client;
    try {
        const ownerId = String(req.body.owner_id || '').trim();
        const title = String(req.body.title || '').trim();
        const description = String(req.body.description || '').trim();
        if (!ownerId || !title || title.length > 120 || description.length > 5000) return res.status(400).json({ message: 'Provide an owner planet, title, and description.' });
        client = await pool.connect(); await client.query('BEGIN');
        const created = await client.query('INSERT INTO public.project (owner_id, title, description) VALUES ($1, $2, $3) RETURNING project_id', [ownerId, title, description]);
        const id = created.rows[0].project_id;
        const icon = await saveImage(req.files?.icon?.[0], id, 'icon');
        const cover = await saveImage(req.files?.cover?.[0], id, 'cover');
        await client.query('UPDATE public.project SET icon_id=$1, cover_id=$2 WHERE project_id=$3', [icon, cover, id]);
        await syncProjectGalaxies(client,id,ownerId,req.body.galaxy_selections,true);
        await client.query('COMMIT');
        res.status(201).json({ project: await getProject(id, req.user.unique_planetname) });
    } catch (error) {
        if (client) await client.query('ROLLBACK').catch(() => {});
        console.error('Could not create project as admin:', error);
        if (error.code === '23503') return res.status(400).json({ message: 'That owner planet was not found.' });
        if (error.status) return res.status(error.status).json({message:error.message});
        res.status(500).json({ message: 'Could not create this project.' });
    } finally { client?.release(); }
};

exports.adminUpdate = async (req, res) => {
    try {
        const id = projectId(req.params.id);
        const title = String(req.body.title || '').trim(); const description = String(req.body.description || '').trim();
        const ownerId = String(req.body.owner_id || '').trim();
        if (!id || !title || title.length > 120 || description.length > 5000 || !ownerId) return res.status(400).json({ message: 'Provide a valid ID, title, owner, and description.' });
        const icon = await saveImage(req.files?.icon?.[0], id, 'icon');
        const cover = await saveImage(req.files?.cover?.[0], id, 'cover');
        const client = await pool.connect();
        try { await client.query('BEGIN');
            const result = await client.query(`UPDATE public.project SET title=$1, description=$2, owner_id=$3,
                icon_id=COALESCE($4, icon_id), cover_id=COALESCE($5, cover_id), updated_at=NOW()
                WHERE project_id=$6 RETURNING project_id`, [title, description, ownerId, icon, cover, id]);
            if (!result.rows.length) { await client.query('ROLLBACK'); return res.status(404).json({ message: 'Project not found.' }); }
            await syncProjectGalaxies(client,id,ownerId,req.body.galaxy_selections,true);
            await client.query('COMMIT');
        } catch (error) { await client.query('ROLLBACK').catch(()=>{}); throw error; } finally { client.release(); }
        res.json({ project: await getProject(id, req.user.unique_planetname) });
    } catch (error) { console.error('Could not update project as admin:', error); if (error.code === '23503') return res.status(400).json({ message: 'That owner planet was not found.' }); if(error.status)return res.status(error.status).json({message:error.message}); res.status(500).json({ message: 'Could not update this project.' }); }
};

exports.adminDelete = async (req, res) => {
    try { const id = projectId(req.params.id); if (!id) return res.status(400).json({ message: 'Enter a valid project ID.' }); const result = await query('DELETE FROM public.project WHERE project_id=$1 RETURNING project_id', [id]); if (!result.rows.length) return res.status(404).json({ message: 'Project not found.' }); await Promise.all(['icon','cover'].map(kind => fs.unlink(path.join(imageDirectory, `${id}-${kind}.png`)).catch(() => {}))); res.json({ message: 'Project deleted.' }); }
    catch (error) { console.error('Could not delete project as admin:', error); res.status(500).json({ message: 'Could not delete this project.' }); }
};
