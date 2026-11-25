const { query } = require('../database');

exports.getProfile = async (req, res) => {
    try {
        const planetname = req.params.planetname;
        const planetResult = await query(
            `SELECT unique_planetname, planet_name, user_icon
             FROM public.planet
             WHERE unique_planetname = $1`,
            [planetname]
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

        res.json({
            planet: planetResult.rows[0],
            discoveries: discoveryResult.rows
        });
    } catch (error) {
        console.error('Could not load planet profile:', error);
        res.status(500).json({ message: 'Could not load this profile right now.' });
    }
};
