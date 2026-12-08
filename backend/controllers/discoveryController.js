const path = require("path");
const fs = require("fs");
const sharp = require("sharp");
const { query, pool } = require("../database");

const IMAGES_DIR = path.join(__dirname, "../../images");

const saveUploadedImage = (buffer, imgId) => {
    if (!fs.existsSync(IMAGES_DIR)) {
        fs.mkdirSync(IMAGES_DIR, { recursive: true });
    }
    const targetPath = path.join(IMAGES_DIR, `${imgId}.png`);
    fs.writeFileSync(targetPath, buffer);
};

async function allocateDiscoveryImageId(client) {
    const sequenceResult = await client.query(
        "SELECT pg_get_serial_sequence('public.discovery', 'img_id') AS sequence_name"
    );
    const sequenceName = sequenceResult.rows[0].sequence_name;
    const maxResult = await client.query(
        'SELECT COALESCE(MAX(img_id), 0)::bigint AS max_img_id FROM public.discovery'
    );
    const maxImgId = Number(maxResult.rows[0].max_img_id);

    // Repair sequence drift (for example after importing a database dump).
    await client.query('SELECT setval($1::regclass, $2, $3)', [
        sequenceName,
        maxImgId || 1,
        maxImgId > 0
    ]);

    // Image files can outlive rolled-back database transactions. Never reuse one.
    while (true) {
        const nextResult = await client.query(
            'SELECT nextval($1::regclass) AS img_id',
            [sequenceName]
        );
        const imgId = Number(nextResult.rows[0].img_id);
        if (!fs.existsSync(path.join(IMAGES_DIR, `${imgId}.png`))) return imgId;
    }
}

function parseProjectIds(value) {
    if (value === undefined) return null;
    const raw = Array.isArray(value) ? value : String(value).split(',').filter(Boolean);
    const ids = [...new Set(raw.map(Number))];
    if (ids.some(id => !Number.isSafeInteger(id) || id < 1)) {
        const error = new Error('Choose valid projects.'); error.status = 400; throw error;
    }
    return ids;
}

async function syncDiscoveryProjects(client, discoveryId, planetId, value) {
    const projectIds = parseProjectIds(value);
    if (projectIds === null) return;
    if (projectIds.length) {
        const allowed = await client.query(`SELECT p.project_id FROM public.project p
            WHERE p.project_id = ANY($1::bigint[]) AND (p.owner_id = $2 OR EXISTS (
                SELECT 1 FROM public.project_member m WHERE m.project_id = p.project_id
                AND m.planet_id = $2 AND m.status = 'accepted'
            ))`, [projectIds, planetId]);
        if (allowed.rows.length !== projectIds.length) {
            const error = new Error('You can only assign discoveries to projects you belong to.'); error.status = 403; throw error;
        }
    }
    await client.query('DELETE FROM public.project_discovery WHERE discovery_id = $1', [discoveryId]);
    for (const projectId of projectIds) {
        await client.query(`INSERT INTO public.project_discovery (project_id, discovery_id)
            VALUES ($1, $2) ON CONFLICT DO NOTHING`, [projectId, discoveryId]);
    }
}

function parseGalaxySelections(value) {
    if (value === undefined) return null;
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

async function syncDiscoveryGalaxies(client, discoveryId, planetId, value) {
    const selections = parseGalaxySelections(value);
    if (selections === null) return;
    const ownership = await client.query('SELECT planet_id FROM public.discovery WHERE discovery_id=$1', [discoveryId]);
    if (!ownership.rows.length || ownership.rows[0].planet_id !== planetId) return;
    if (selections.length) {
        const ids = [...new Set(selections.map(item => item.galaxy_id))];
        const allowed = await client.query(`SELECT g.galaxy_id FROM public.galaxy g WHERE g.galaxy_id=ANY($1::bigint[])
            AND (g.owner_id=$2 OR EXISTS(SELECT 1 FROM public.galaxy_member gm WHERE gm.galaxy_id=g.galaxy_id AND gm.planet_id=$2 AND gm.status='accepted'))`, [ids, planetId]);
        if (allowed.rows.length !== ids.length) throw Object.assign(new Error('You can only add discoveries to galaxies you belong to.'), { status: 403 });
        for (const selection of selections) {
            if (!selection.system_id) continue;
            const allowedSystem = await client.query(`SELECT 1 FROM public.galaxy_system s JOIN public.galaxy g ON g.galaxy_id=s.galaxy_id
                WHERE s.system_id=$1 AND s.galaxy_id=$2 AND (g.owner_id=$3 OR EXISTS(SELECT 1 FROM public.galaxy_system_member sm WHERE sm.system_id=s.system_id AND sm.planet_id=$3))`, [selection.system_id, selection.galaxy_id, planetId]);
            if (!allowedSystem.rows.length) throw Object.assign(new Error('You can only choose systems you belong to.'), { status: 403 });
        }
    }
    await client.query('DELETE FROM public.galaxy_discovery WHERE discovery_id=$1', [discoveryId]);
    for (const selection of selections) await client.query('INSERT INTO public.galaxy_discovery(galaxy_id,discovery_id,system_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING', [selection.galaxy_id, discoveryId, selection.system_id]);
}

const discoveryController = {
    searchAssociations: async (req, res) => {
        try {
            const planetId = String(req.params.planetname || '').trim();
            const term = String(req.query.q || '').trim();
            const planet = await query('SELECT 1 FROM public.planet WHERE unique_planetname=$1', [planetId]);
            if (!planet.rows.length) return res.status(404).json({ message: 'Planet not found.' });
            const [projects, galaxyRows] = await Promise.all([
                query(`SELECT p.project_id,p.title,p.icon_id,p.owner_id,owner.planet_name AS owner_name
                    FROM public.project p JOIN public.planet owner ON owner.unique_planetname=p.owner_id
                    WHERE (p.owner_id=$1 OR EXISTS(SELECT 1 FROM public.project_member m WHERE m.project_id=p.project_id AND m.planet_id=$1 AND m.status='accepted'))
                    AND ($2='' OR p.title ILIKE $3 OR p.description ILIKE $3 OR p.owner_id ILIKE $3) ORDER BY p.updated_at DESC`, [planetId, term, `%${term}%`]),
                query(`SELECT g.galaxy_id,g.name,g.owner_id FROM public.galaxy g
                    WHERE (g.owner_id=$1 OR EXISTS(SELECT 1 FROM public.galaxy_member m WHERE m.galaxy_id=g.galaxy_id AND m.planet_id=$1 AND m.status='accepted'))
                    AND ($2='' OR g.name ILIKE $3) ORDER BY g.name`, [planetId, term, `%${term}%`])
            ]);
            const galaxies = await Promise.all(galaxyRows.rows.map(async galaxy => {
                const systems = await query(`SELECT s.system_id,s.name,s.color_index FROM public.galaxy_system s
                    WHERE s.galaxy_id=$1 AND ($2 OR EXISTS(SELECT 1 FROM public.galaxy_system_member sm WHERE sm.system_id=s.system_id AND sm.planet_id=$3)) ORDER BY s.name`,
                    [galaxy.galaxy_id, galaxy.owner_id === planetId, planetId]);
                return { ...galaxy, systems: systems.rows };
            }));
            res.json({ projects: projects.rows, galaxies });
        } catch (error) {
            console.error('Could not load discovery associations:', error);
            res.status(500).json({ message: 'Could not load projects and galaxies right now.' });
        }
    },

    searchPlanets: async (req, res) => {
        try {
            const queryParam = (req.query.q || "").trim();
            if (!queryParam) {
                return res.status(200).json([]);
            }

            const sql = `
                SELECT unique_planetname, planet_name, planet_email
                FROM PLANET
                WHERE LOWER(unique_planetname) LIKE LOWER($1)
                   OR LOWER(planet_name) LIKE LOWER($1)
                LIMIT 10;
            `;
            const result = await query(sql, [`%${queryParam}%`]);
            const formatted = result.rows.map(acc => ({
                planetname: acc.unique_planetname,
                name: acc.planet_name,
                email: acc.planet_email
            }));

            res.status(200).json(formatted);
        } catch (error) {
            console.error("Error searching planets:", error);
            res.status(500).json({ message: "Database query error" });
        }
    },

    getAllDiscoveries: async (req, res) => {
        try {
            const paginated = req.query.limit !== undefined || req.query.offset !== undefined;
            const limit = Math.min(10, Math.max(1, Number(req.query.limit) || 10));
            const offset = Math.max(0, Number(req.query.offset) || 0);
            const sql = `
                SELECT
                    d.discovery_id,
                    d.caption,
                    d.planet_id AS planetname,
                    p.planet_name,
                    p.user_icon,
                    d.img_id,
                    d.created_at,
                    COALESCE((SELECT count(*)::int FROM public.discovery_like l WHERE l.discovery_id=d.discovery_id),0) AS incentive_count,
                    COALESCE((SELECT sum((SELECT count(*) FROM public.planet_follow f WHERE f.followed_id=l.planet_id))::int FROM public.discovery_like l WHERE l.discovery_id=d.discovery_id),0) AS incentive_reach_score,
                    COALESCE((SELECT count(*)::int FROM public.planet_follow f WHERE f.followed_id=d.planet_id),0) AS follower_count,
                    EXISTS(SELECT 1 FROM public.planet_follow f WHERE f.follower_id=$1 AND f.followed_id=d.planet_id) AS is_following,
                    COALESCE((SELECT array_agg(pd.project_id ORDER BY pd.project_id)
                        FROM public.project_discovery pd WHERE pd.discovery_id = d.discovery_id), ARRAY[]::bigint[]) AS project_ids,
                    COALESCE((SELECT json_agg(json_build_object('galaxy_id',gd.galaxy_id,'system_id',gd.system_id) ORDER BY gd.galaxy_id,gd.system_id NULLS FIRST)
                        FROM public.galaxy_discovery gd JOIN public.galaxy g ON g.galaxy_id=gd.galaxy_id WHERE gd.discovery_id=d.discovery_id
                        AND (g.is_public=TRUE OR g.owner_id=$1 OR EXISTS(SELECT 1 FROM public.galaxy_member gm WHERE gm.galaxy_id=g.galaxy_id AND gm.planet_id=$1 AND gm.status='accepted'))), '[]'::json) AS galaxy_selections,
                    COALESCE(d.planet_id = $1, FALSE) AS is_owner
                FROM public.discovery d
                LEFT JOIN public.planet p ON p.unique_planetname = d.planet_id
                ORDER BY d.created_at DESC, d.discovery_id DESC ${paginated ? 'LIMIT $2 OFFSET $3' : ''};
            `;
            const result = paginated
                ? await query(sql, [req.user.unique_planetname, limit, offset])
                : await query(sql, [req.user.unique_planetname]);
            res.status(200).json(result.rows);
        } catch (error) {
            console.error("Error fetching discoveries:", error);
            res.status(500).json({ message: "Database query error" });
        }
    },

    getDiscoveryById: async (req, res) => {
        try {
            const discovery_id = parseInt(req.params.id, 10);
            const sql = `
                SELECT
                    d.discovery_id,
                    d.caption,
                    d.planet_id AS planetname,
                    p.planet_name,
                    p.user_icon,
                    d.img_id,
                    COALESCE((SELECT array_agg(pd.project_id ORDER BY pd.project_id)
                        FROM public.project_discovery pd WHERE pd.discovery_id = d.discovery_id), ARRAY[]::bigint[]) AS project_ids,
                    COALESCE((SELECT json_agg(json_build_object('galaxy_id',gd.galaxy_id,'system_id',gd.system_id) ORDER BY gd.galaxy_id,gd.system_id NULLS FIRST)
                        FROM public.galaxy_discovery gd JOIN public.galaxy g ON g.galaxy_id=gd.galaxy_id WHERE gd.discovery_id=d.discovery_id
                        AND (g.is_public=TRUE OR g.owner_id=$2 OR EXISTS(SELECT 1 FROM public.galaxy_member gm WHERE gm.galaxy_id=g.galaxy_id AND gm.planet_id=$2 AND gm.status='accepted'))), '[]'::json) AS galaxy_selections,
                    COALESCE(d.planet_id = $2, FALSE) AS is_owner
                FROM public.discovery d
                LEFT JOIN public.planet p ON p.unique_planetname = d.planet_id
                WHERE d.discovery_id = $1;
            `;
            const result = await query(sql, [discovery_id, req.user.unique_planetname]);

            if (result.rows.length === 0) {
                return res.status(404).json({ message: "Discovery not found" });
            }

            res.status(200).json(result.rows[0]);
        } catch (error) {
            console.error("Error fetching discovery by ID:", error);
            res.status(500).json({ message: "Database query error" });
        }
    },

    getInteractions: async (req, res) => {
        const id = Number(req.params.id);
        if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid discovery.' });
        try {
            const result = await query(`SELECT d.discovery_id,d.created_at,d.planet_id AS planetname,p.planet_name,p.user_icon,
                COALESCE((SELECT count(*)::int FROM public.discovery_like l WHERE l.discovery_id=d.discovery_id),0) AS incentive_count,
                COALESCE((SELECT count(*)::int FROM public.discovery_comment c WHERE c.discovery_id=d.discovery_id),0) AS comment_count,
                EXISTS(SELECT 1 FROM public.discovery_like l WHERE l.discovery_id=d.discovery_id AND l.planet_id=$2) AS is_incentivized,
                COALESCE(d.planet_id=$2,FALSE) AS is_owner,
                COALESCE((SELECT count(*)::int FROM public.planet_follow f WHERE f.followed_id=d.planet_id),0) AS follower_count,
                EXISTS(SELECT 1 FROM public.planet_follow f WHERE f.follower_id=$2 AND f.followed_id=d.planet_id) AS is_following,
                COALESCE((SELECT json_agg(json_build_object('id',g.galaxy_id,'name',g.name) ORDER BY g.name)
                    FROM public.galaxy_discovery gd JOIN public.galaxy g ON g.galaxy_id=gd.galaxy_id
                    WHERE gd.discovery_id=d.discovery_id AND (g.is_public=TRUE OR g.owner_id=$2 OR EXISTS(
                        SELECT 1 FROM public.galaxy_member gm WHERE gm.galaxy_id=g.galaxy_id AND gm.planet_id=$2 AND gm.status='accepted'))),'[]'::json) AS galaxies,
                COALESCE((SELECT json_agg(json_build_object('id',p.project_id,'name',p.title) ORDER BY p.title)
                    FROM public.project_discovery pd JOIN public.project p ON p.project_id=pd.project_id
                    WHERE pd.discovery_id=d.discovery_id),'[]'::json) AS projects
                FROM public.discovery d LEFT JOIN public.planet p ON p.unique_planetname=d.planet_id WHERE d.discovery_id=$1`, [id, req.user.unique_planetname]);
            if (!result.rows.length) return res.status(404).json({ message: 'Discovery not found.' });
            res.json(result.rows[0]);
        } catch (error) {
            console.error('Could not load discovery interactions:', error);
            res.status(500).json({ message: 'Could not load discovery interactions.' });
        }
    },

    getInteractionsBatch: async (req, res) => {
        const raw = String(req.query.ids || '').split(',').filter(Boolean);
        const ids = [...new Set(raw.map(Number))];
        if (!ids.length || ids.length > 200 || ids.some(id => !Number.isSafeInteger(id) || id < 1)) {
            return res.status(400).json({ message: 'Choose up to 200 valid discoveries.' });
        }
        try {
            const result = await query(`SELECT d.discovery_id,d.created_at,d.planet_id AS planetname,p.planet_name,p.user_icon,
                (SELECT count(*)::int FROM public.discovery_like l WHERE l.discovery_id=d.discovery_id) AS incentive_count,
                (SELECT count(*)::int FROM public.discovery_comment c WHERE c.discovery_id=d.discovery_id) AS comment_count,
                EXISTS(SELECT 1 FROM public.discovery_like l WHERE l.discovery_id=d.discovery_id AND l.planet_id=$2) AS is_incentivized,
                COALESCE(d.planet_id=$2,FALSE) AS is_owner,
                (SELECT count(*)::int FROM public.planet_follow f WHERE f.followed_id=d.planet_id) AS follower_count,
                EXISTS(SELECT 1 FROM public.planet_follow f WHERE f.follower_id=$2 AND f.followed_id=d.planet_id) AS is_following,
                COALESCE((SELECT json_agg(json_build_object('id',g.galaxy_id,'name',g.name) ORDER BY g.name)
                    FROM public.galaxy_discovery gd JOIN public.galaxy g ON g.galaxy_id=gd.galaxy_id
                    WHERE gd.discovery_id=d.discovery_id AND (g.is_public=TRUE OR g.owner_id=$2 OR EXISTS(
                        SELECT 1 FROM public.galaxy_member gm WHERE gm.galaxy_id=g.galaxy_id AND gm.planet_id=$2 AND gm.status='accepted'))),'[]'::json) AS galaxies,
                COALESCE((SELECT json_agg(json_build_object('id',pr.project_id,'name',pr.title) ORDER BY pr.title)
                    FROM public.project_discovery pd JOIN public.project pr ON pr.project_id=pd.project_id
                    WHERE pd.discovery_id=d.discovery_id),'[]'::json) AS projects
                FROM public.discovery d LEFT JOIN public.planet p ON p.unique_planetname=d.planet_id
                WHERE d.discovery_id=ANY($1::int[])`, [ids, req.user.unique_planetname]);
            res.json({ interactions: result.rows });
        } catch (error) {
            console.error('Could not load discovery interactions:', error);
            res.status(500).json({ message: 'Could not load discovery interactions.' });
        }
    },

    shareDiscovery: async (req, res) => {
        let client;
        let imagePath;
        let imageCreated = false;
        try {
            if (!req.file || !req.file.mimetype.startsWith('image/')) {
                return res.status(400).json({ message: 'Choose a photo to share.' });
            }
            const caption = String(req.body.caption ?? '').trim();
            if (caption.length > 2200) {
                return res.status(400).json({ message: 'Captions can be up to 2,200 characters.' });
            }

            const planetname = req.user.unique_planetname;
            client = await pool.connect();
            await client.query('BEGIN');
            await client.query('LOCK TABLE public.discovery IN EXCLUSIVE MODE');
            const idResult = await client.query(
                'SELECT COALESCE(MAX(discovery_id), 0) + 1 AS next_id FROM public.discovery'
            );
            const discoveryId = Number(idResult.rows[0].next_id);
            const imgId = await allocateDiscoveryImageId(client);
            const result = await client.query(
                `INSERT INTO public.discovery (discovery_id, planet_id, img_id, caption)
                 VALUES ($1, $2, $3, $4)
                 RETURNING discovery_id, planet_id AS planetname, caption, img_id`,
                [discoveryId, planetname, imgId, caption]
            );

            const imageBuffer = await sharp(req.file.buffer).rotate().png().toBuffer();
            imagePath = path.join(IMAGES_DIR, `${imgId}.png`);
            if (!fs.existsSync(IMAGES_DIR)) fs.mkdirSync(IMAGES_DIR, { recursive: true });
            fs.writeFileSync(imagePath, imageBuffer, { flag: 'wx' });
            imageCreated = true;
            await syncDiscoveryProjects(client, discoveryId, planetname, req.body.project_ids);
            await syncDiscoveryGalaxies(client, discoveryId, planetname, req.body.galaxy_selections);
            await client.query(`INSERT INTO public.app_notification(recipient_id,actor_id,notification_type,discovery_id)
                SELECT recipient_id,$1,'discovery_post',$2 FROM (
                    SELECT follower_id AS recipient_id FROM public.planet_follow WHERE followed_id=$1
                    UNION SELECT gf.follower_id FROM public.galaxy_discovery gd JOIN public.galaxy_follow gf ON gf.galaxy_id=gd.galaxy_id WHERE gd.discovery_id=$2
                    UNION SELECT gf.follower_id FROM public.project_discovery pd JOIN public.galaxy_project gp ON gp.project_id=pd.project_id JOIN public.galaxy_follow gf ON gf.galaxy_id=gp.galaxy_id WHERE pd.discovery_id=$2
                    UNION SELECT pf.follower_id FROM public.project_discovery pd JOIN public.project_follow pf ON pf.project_id=pd.project_id WHERE pd.discovery_id=$2
                ) followers WHERE recipient_id<>$1`, [planetname, discoveryId]);
            await client.query('COMMIT');

            res.status(201).json({ message: 'Discovery shared successfully.', discovery: result.rows[0] });
        } catch (error) {
            if (client) await client.query('ROLLBACK').catch(() => {});
            if (imageCreated && imagePath && fs.existsSync(imagePath)) fs.unlinkSync(imagePath);
            console.error('Error sharing discovery:', error);
            if (/unsupported image format|input buffer contains|invalid image/i.test(error.message || '')) {
                return res.status(400).json({ message: 'The selected photo could not be read.' });
            }
            if (error.status) return res.status(error.status).json({ message: error.message });
            if (error.code === '23503') {
                return res.status(400).json({ message: 'Your planet could not be found. Sign in again and retry.' });
            }
            res.status(500).json({ message: 'Could not share this discovery right now.' });
        } finally {
            if (client) client.release();
        }
    },

    updateOwnDiscovery: async (req, res) => {
        let client;
        let newImagePath;
        let previousImgId;
        try {
            const discoveryId = Number.parseInt(req.params.id, 10);
            const caption = String(req.body.caption ?? '').trim();
            if (!Number.isSafeInteger(discoveryId) || discoveryId < 1) {
                return res.status(400).json({ message: 'Enter a valid discovery ID.' });
            }
            if (caption.length > 2200) {
                return res.status(400).json({ message: 'Captions can be up to 2,200 characters.' });
            }
            if (req.file && !req.file.mimetype.startsWith('image/')) {
                return res.status(400).json({ message: 'Choose an image file.' });
            }
            const imageBuffer = req.file
                ? await sharp(req.file.buffer).rotate().png().toBuffer()
                : null;

            client = await pool.connect();
            await client.query('BEGIN');
            const existing = await client.query(
                `SELECT img_id FROM public.discovery
                 WHERE discovery_id = $1 AND planet_id = $2
                 FOR UPDATE`,
                [discoveryId, req.user.unique_planetname]
            );
            if (!existing.rows.length) {
                await client.query('ROLLBACK');
                return res.status(404).json({ message: 'Your discovery was not found.' });
            }
            previousImgId = existing.rows[0].img_id;
            await syncDiscoveryProjects(client, discoveryId, req.user.unique_planetname, req.body.project_ids);
            await syncDiscoveryGalaxies(client, discoveryId, req.user.unique_planetname, req.body.galaxy_selections);

            let updated;
            if (imageBuffer) {
                updated = await client.query(
                    `UPDATE public.discovery
                     SET caption = $1, img_id = DEFAULT
                     WHERE discovery_id = $2 AND planet_id = $3
                     RETURNING discovery_id, planet_id AS planetname, caption, img_id`,
                    [caption, discoveryId, req.user.unique_planetname]
                );
                const newImgId = updated.rows[0].img_id;
                newImagePath = path.join(IMAGES_DIR, `${newImgId}.png`);
                if (!fs.existsSync(IMAGES_DIR)) fs.mkdirSync(IMAGES_DIR, { recursive: true });
                fs.writeFileSync(newImagePath, imageBuffer, { flag: 'wx' });
            } else {
                updated = await client.query(
                    `UPDATE public.discovery
                     SET caption = $1
                     WHERE discovery_id = $2 AND planet_id = $3
                     RETURNING discovery_id, planet_id AS planetname, caption, img_id`,
                    [caption, discoveryId, req.user.unique_planetname]
                );
            }
            await client.query('COMMIT');

            if (imageBuffer && Number(previousImgId) !== Number(updated.rows[0].img_id)) {
                const oldImagePath = path.join(IMAGES_DIR, `${previousImgId}.png`);
                if (fs.existsSync(oldImagePath)) fs.unlinkSync(oldImagePath);
            }
            res.json({ message: 'Discovery updated.', discovery: updated.rows[0] });
        } catch (error) {
            if (client) await client.query('ROLLBACK').catch(() => {});
            if (newImagePath && fs.existsSync(newImagePath)) fs.unlinkSync(newImagePath);
            console.error('Error updating owned discovery:', error);
            if (error.status) return res.status(error.status).json({ message: error.message });
            if (/unsupported image format|input buffer contains|invalid image/i.test(error.message || '')) {
                return res.status(400).json({ message: 'The selected image could not be read.' });
            }
            res.status(500).json({ message: 'Could not update this discovery right now.' });
        } finally {
            if (client) client.release();
        }
    },

    getComments: async (req, res) => {
        try {
            const discoveryId = Number.parseInt(req.params.id, 10);
            if (!Number.isSafeInteger(discoveryId) || discoveryId < 1) {
                return res.status(400).json({ message: 'Enter a valid discovery ID.' });
            }
            const result = await query(
                `SELECT c.comment_id, c.discovery_id, c.comment_text, c.created_at,
                        c.planet_id AS planetname, p.planet_name, p.user_icon
                 FROM public.discovery_comment c
                 JOIN public.planet p ON p.unique_planetname = c.planet_id
                 WHERE c.discovery_id = $1
                 ORDER BY c.created_at ASC, c.comment_id ASC`,
                [discoveryId]
            );
            res.json({ comments: result.rows });
        } catch (error) {
            console.error('Could not load discovery comments:', error);
            res.status(500).json({ message: 'Could not load comments right now.' });
        }
    },

    addComment: async (req, res) => {
        try {
            const discoveryId = Number.parseInt(req.params.id, 10);
            const commentText = String(req.body.comment_text || '').trim();
            if (!Number.isSafeInteger(discoveryId) || discoveryId < 1) {
                return res.status(400).json({ message: 'Enter a valid discovery ID.' });
            }
            if (!commentText || commentText.length > 2000) {
                return res.status(400).json({ message: 'Write a comment of 1–2,000 characters.' });
            }
            const result = await query(
                `INSERT INTO public.discovery_comment (discovery_id, planet_id, comment_text)
                 VALUES ($1, $2, $3)
                 RETURNING comment_id, discovery_id, planet_id AS planetname, comment_text, created_at`,
                [discoveryId, req.user.unique_planetname, commentText]
            );
            res.status(201).json({ comment: {
                ...result.rows[0],
                planet_name: req.user.planet_name,
                user_icon: req.user.user_icon
            } });
        } catch (error) {
            console.error('Could not add discovery comment:', error);
            if (error.code === '23503') {
                return res.status(404).json({ message: 'This discovery could not be found.' });
            }
            res.status(500).json({ message: 'Could not add your comment right now.' });
        }
    },

    deleteOwnDiscovery: async (req, res) => {
        try {
            const discoveryId = Number.parseInt(req.params.id, 10);
            if (!Number.isSafeInteger(discoveryId) || discoveryId < 1) {
                return res.status(400).json({ message: 'Enter a valid discovery ID.' });
            }
            const result = await query(
                `DELETE FROM public.discovery
                 WHERE discovery_id = $1 AND planet_id = $2
                 RETURNING img_id`,
                [discoveryId, req.user.unique_planetname]
            );
            if (!result.rows.length) return res.status(404).json({ message: 'Your discovery was not found.' });
            const imagePath = path.join(IMAGES_DIR, `${result.rows[0].img_id}.png`);
            if (fs.existsSync(imagePath)) fs.unlinkSync(imagePath);
            res.json({ message: 'Discovery deleted.' });
        } catch (error) {
            console.error('Could not delete owned discovery:', error);
            res.status(500).json({ message: 'Could not delete this discovery right now.' });
        }
    },

    
    createDiscovery: async (req, res) => {
        console.log("req.body:", req.body);
        console.log("req.file:", req.file);

        let client;
        try {
            // Handle field naming variations sent from the frontend
            const discovery_id = req.body.discovery_id || req.body.discoveryid;
            const planetname = req.body.planetname || req.body.planet_id || req.body["creator planetname"];
            const caption = req.body.caption;

            // Verify that discovery_id, planetname, caption, and an uploaded image file are ALL provided
            if (!discovery_id || !planetname || !caption || !req.file) {
                return res.status(400).json({ 
                    message: "Discovery ID, planetname, caption, and an image file are required." 
                });
            }

            const insertSql = `
                INSERT INTO DISCOVERY (discovery_id, planet_id, img_id, caption)
                VALUES ($1, $2, DEFAULT, $3)
                RETURNING discovery_id AS discovery_id, planet_id AS planetname, caption AS caption, img_id;
            `;

            client = await pool.connect();
            await client.query('BEGIN');
            const result = await client.query(insertSql, [parseInt(discovery_id, 10), planetname, caption]);
            const createdDiscovery = result.rows[0];

            // Save the image buffer using the returned img_id
            saveUploadedImage(req.file.buffer, createdDiscovery.img_id);
            await syncDiscoveryProjects(client, createdDiscovery.discovery_id, planetname, req.body.project_ids);
            await syncDiscoveryGalaxies(client, createdDiscovery.discovery_id, planetname, req.body.galaxy_selections);
            await client.query(`INSERT INTO public.app_notification(recipient_id,actor_id,notification_type,discovery_id)
                SELECT recipient_id,$1,'discovery_post',$2 FROM (
                    SELECT follower_id AS recipient_id FROM public.planet_follow WHERE followed_id=$1
                    UNION SELECT gf.follower_id FROM public.galaxy_discovery gd JOIN public.galaxy_follow gf ON gf.galaxy_id=gd.galaxy_id WHERE gd.discovery_id=$2
                    UNION SELECT gf.follower_id FROM public.project_discovery pd JOIN public.galaxy_project gp ON gp.project_id=pd.project_id JOIN public.galaxy_follow gf ON gf.galaxy_id=gp.galaxy_id WHERE pd.discovery_id=$2
                    UNION SELECT pf.follower_id FROM public.project_discovery pd JOIN public.project_follow pf ON pf.project_id=pd.project_id WHERE pd.discovery_id=$2
                ) followers WHERE recipient_id<>$1`, [planetname, createdDiscovery.discovery_id]);
            await client.query('COMMIT');

            res.status(201).json({ message: "Discovery created successfully", discovery: createdDiscovery });

        } catch (error) {
            if (client) await client.query('ROLLBACK').catch(() => {});
            if (error.status) return res.status(error.status).json({ message: error.message });
            if (error.code === '23505') { // PostgreSQL duplicate primary key / unique constraint error
                return res.status(400).json({ message: "A discovery with this Discovery ID already exists." });
            }
            console.error("Error creating discovery:", error);
            res.status(500).json({ message: "Failed to create discovery in database" });
        } finally {
            if (client) client.release();
        }
    },

    updateDiscovery: async (req, res) => {
        let client;
        try {
            const discovery_id = parseInt(req.params.id, 10);
            const { planetname, caption } = req.body;

            const planetCheck = await query(
                "SELECT unique_planetname FROM PLANET WHERE unique_planetname = $1",
                [planetname]
            );

            if (planetCheck.rows.length === 0) {
                return res.status(400).json({ message: "Creator planetname does not exist in PLANET table." });
            }

            const updateSql = `
                UPDATE DISCOVERY
                SET planet_id = $1, caption = $2
                WHERE discovery_id = $3
                RETURNING discovery_id AS discovery_id, planet_id AS planetname, caption AS caption, img_id;
            `;
            client = await pool.connect();
            await client.query('BEGIN');
            const result = await client.query(updateSql, [planetname, caption, discovery_id]);

            if (result.rows.length === 0) {
                await client.query('ROLLBACK');
                return res.status(404).json({ message: "Discovery not found" });
            }

            const targetImgId = result.rows[0].img_id;

            if (req.file && req.file.buffer) {
                saveUploadedImage(req.file.buffer, targetImgId);
            }

            await syncDiscoveryProjects(client, discovery_id, planetname, req.body.project_ids);
            await syncDiscoveryGalaxies(client, discovery_id, planetname, req.body.galaxy_selections);
            await client.query('COMMIT');

            res.status(200).json({ message: "Discovery updated successfully", discovery: result.rows[0] });

        } catch (error) {
            if (client) await client.query('ROLLBACK').catch(() => {});
            if (error.status) return res.status(error.status).json({ message: error.message });
            console.error("Error updating discovery:", error);
            res.status(500).json({ message: "Failed to update discovery in database" });
        } finally {
            if (client) client.release();
        }
    },

    deleteDiscovery: async (req, res) => {
        try {
            const discovery_id = parseInt(req.params.id, 10);

            const deleteSql = "DELETE FROM DISCOVERY WHERE discovery_id = $1 RETURNING discovery_id, img_id;";
            const result = await query(deleteSql, [discovery_id]);

            if (result.rows.length === 0) {
                return res.status(404).json({ message: "Discovery not found" });
            }

            const deletedImgId = result.rows[0].img_id;
            const imagePath = path.join(IMAGES_DIR, `${deletedImgId}.png`);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }

            res.status(200).json({ message: `Discovery #${discovery_id} deleted successfully` });

        } catch (error) {
            console.error("Error deleting discovery:", error);
            res.status(500).json({ message: "Failed to delete discovery from database" });
        }
    }
};

module.exports = discoveryController;
