const fs = require('fs/promises');
const path = require('path');
const { pool } = require('../database');

const ICONS_DIR = path.join(__dirname, '../../user_icons');
const SAFE_PLANET_NAME = /^[A-Za-z0-9_-]{1,64}$/;

async function fileExists(filePath) {
    try {
        await fs.access(filePath);
        return true;
    } catch {
        return false;
    }
}

async function main() {
    const client = await pool.connect();
    const movedFiles = [];
    let updated = 0;

    try {
        await client.query('BEGIN');
        const result = await client.query(
            'SELECT unique_planetname, user_icon FROM planet WHERE user_icon IS NOT NULL FOR UPDATE'
        );

        for (const planet of result.rows) {
            const planetname = planet.unique_planetname;
            if (!SAFE_PLANET_NAME.test(planetname)) {
                throw new Error(`Planet name "${planetname}" cannot be safely used as an icon filename.`);
            }

            if (planet.user_icon === 'default-avatar.jpg') {
                await client.query('UPDATE planet SET user_icon = NULL WHERE unique_planetname = $1', [planetname]);
                updated++;
                continue;
            }

            const oldFilename = planet.user_icon.endsWith('.png')
                ? planet.user_icon
                : `${planet.user_icon}.png`;
            if (path.basename(oldFilename) !== oldFilename) {
                throw new Error(`Unsafe existing icon filename for ${planetname}.`);
            }

            const oldPath = path.join(ICONS_DIR, oldFilename);
            const newFilename = `${planetname}.png`;
            const newPath = path.join(ICONS_DIR, newFilename);
            const oldExists = await fileExists(oldPath);
            const newExists = await fileExists(newPath);

            if (oldPath !== newPath && oldExists && newExists) {
                throw new Error(`Both old and planet-named icon files exist for ${planetname}; no files were overwritten.`);
            }
            if (oldPath !== newPath && oldExists) {
                await fs.rename(oldPath, newPath);
                movedFiles.push([oldPath, newPath]);
            }

            const hasIconFile = oldExists || newExists;
            await client.query(
                'UPDATE planet SET user_icon = $1 WHERE unique_planetname = $2',
                [hasIconFile ? planetname : null, planetname]
            );
            updated++;
        }

        await client.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM pg_constraint
                    WHERE conname = 'ck_planet_icon_identifier'
                      AND conrelid = 'public.planet'::regclass
                ) THEN
                    ALTER TABLE public.planet
                        ADD CONSTRAINT ck_planet_icon_identifier
                        CHECK (user_icon IS NULL OR user_icon = unique_planetname);
                END IF;
            END;
            $$;
        `);

        await client.query('COMMIT');
        console.log(`Updated ${updated} planet icon reference(s).`);
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        for (const [oldPath, newPath] of movedFiles.reverse()) {
            await fs.rename(newPath, oldPath).catch(() => {});
        }
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
