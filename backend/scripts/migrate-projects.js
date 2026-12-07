const fs = require('fs/promises');
const path = require('path');
const { pool } = require('../database');

async function main() {
    const migrationPath = path.join(__dirname, '../../sql-files/projects-migration.sql');
    const sql = await fs.readFile(migrationPath, 'utf8');
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('COMMIT');
        console.log('Project tables and permissions are ready.');
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

main().catch(error => {
    console.error('Could not apply the projects migration:', error.stack || error.message || String(error));
    process.exitCode = 1;
});
