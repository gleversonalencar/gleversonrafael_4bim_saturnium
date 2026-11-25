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

const discoveryController = {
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
            const sql = `
                SELECT
                    d.discovery_id,
                    d.caption,
                    d.planet_id AS planetname,
                    p.planet_name,
                    p.user_icon,
                    d.img_id,
                    COALESCE(d.planet_id = $1, FALSE) AS is_owner
                FROM public.discovery d
                LEFT JOIN public.planet p ON p.unique_planetname = d.planet_id
                ORDER BY d.discovery_id ASC;
            `;
            const result = await query(sql, [req.user.unique_planetname]);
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

    shareDiscovery: async (req, res) => {
        let client;
        let imagePath;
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
            const result = await client.query(
                `INSERT INTO public.discovery (discovery_id, planet_id, img_id, caption)
                 VALUES ($1, $2, DEFAULT, $3)
                 RETURNING discovery_id, planet_id AS planetname, caption, img_id`,
                [discoveryId, planetname, caption]
            );

            const imageBuffer = await sharp(req.file.buffer).rotate().png().toBuffer();
            const imgId = result.rows[0].img_id;
            imagePath = path.join(IMAGES_DIR, `${imgId}.png`);
            if (!fs.existsSync(IMAGES_DIR)) fs.mkdirSync(IMAGES_DIR, { recursive: true });
            fs.writeFileSync(imagePath, imageBuffer, { flag: 'wx' });
            await client.query('COMMIT');

            res.status(201).json({ message: 'Discovery shared successfully.', discovery: result.rows[0] });
        } catch (error) {
            if (client) await client.query('ROLLBACK').catch(() => {});
            if (imagePath && fs.existsSync(imagePath)) fs.unlinkSync(imagePath);
            console.error('Error sharing discovery:', error);
            if (/unsupported image format|input buffer contains|invalid image/i.test(error.message || '')) {
                return res.status(400).json({ message: 'The selected photo could not be read.' });
            }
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

            const result = await query(insertSql, [parseInt(discovery_id, 10), planetname, caption]);
            const createdDiscovery = result.rows[0];

            // Save the image buffer using the returned img_id
            saveUploadedImage(req.file.buffer, createdDiscovery.img_id);

            res.status(201).json({ message: "Discovery created successfully", discovery: createdDiscovery });

        } catch (error) {
            if (error.code === '23505') { // PostgreSQL duplicate primary key / unique constraint error
                return res.status(400).json({ message: "A discovery with this Discovery ID already exists." });
            }
            console.error("Error creating discovery:", error);
            res.status(500).json({ message: "Failed to create discovery in database" });
        }
    },

    updateDiscovery: async (req, res) => {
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
            const result = await query(updateSql, [planetname, caption, discovery_id]);

            if (result.rows.length === 0) {
                return res.status(404).json({ message: "Discovery not found" });
            }

            const targetImgId = result.rows[0].img_id;

            if (req.file && req.file.buffer) {
                saveUploadedImage(req.file.buffer, targetImgId);
            }

            res.status(200).json({ message: "Discovery updated successfully", discovery: result.rows[0] });

        } catch (error) {
            console.error("Error updating discovery:", error);
            res.status(500).json({ message: "Failed to update discovery in database" });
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
