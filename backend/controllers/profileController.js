const { query } = require('../database');

exports.getProfile = async (req, res) => {
    try {
        const planetname = req.params.planetname;
        const planetResult = await query(
            `SELECT p.unique_planetname, p.planet_name, p.user_icon,
                    (SELECT count(*)::int FROM public.discovery d WHERE d.planet_id=p.unique_planetname) AS discovery_count,
                    (SELECT count(*)::int FROM public.planet_follow f WHERE f.followed_id=p.unique_planetname) AS follower_count,
                    (SELECT count(*)::int FROM public.planet_follow f WHERE f.follower_id=p.unique_planetname) AS following_count,
                    EXISTS(SELECT 1 FROM public.planet_follow f WHERE f.follower_id=$2 AND f.followed_id=p.unique_planetname) AS is_following
             FROM public.planet p WHERE p.unique_planetname = $1`,
            [planetname, req.user.unique_planetname]
        );
        if (!planetResult.rows.length) {
            return res.status(404).json({ message: 'Planet not found.' });
        }

        const discoveryResult = await query(
            `SELECT d.discovery_id, d.planet_id AS planetname, d.caption, d.img_id,
                    p.planet_name, p.user_icon,
                    (d.planet_id = $2) AS is_owner
             FROM public.discovery d
             LEFT JOIN public.planet p ON p.unique_planetname = d.planet_id
             WHERE d.planet_id = $1
             ORDER BY d.discovery_id DESC`,
            [planetname, req.user.unique_planetname]
        );
        const projectResult=await query(`SELECT DISTINCT p.project_id,p.title,p.icon_id,p.cover_id
            FROM public.project p LEFT JOIN public.project_member pm ON pm.project_id=p.project_id
            WHERE p.owner_id=$1 OR (pm.planet_id=$1 AND pm.status='accepted') ORDER BY p.project_id DESC`,[planetname]);
        const galaxyResult=await query(`SELECT DISTINCT g.galaxy_id,g.name,g.icon_id
            FROM public.galaxy g LEFT JOIN public.galaxy_member gm ON gm.galaxy_id=g.galaxy_id
            WHERE g.is_public=TRUE AND (g.owner_id=$1 OR (gm.planet_id=$1 AND gm.status='accepted')) ORDER BY g.galaxy_id DESC`,[planetname]);

        res.json({
            planet: planetResult.rows[0],
            discoveries: discoveryResult.rows,
            projects: projectResult.rows,
            galaxies: galaxyResult.rows
        });
    } catch (error) {
        console.error('Could not load planet profile:', error);
        res.status(500).json({ message: 'Could not load this profile right now.' });
    }
};
