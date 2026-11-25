const readline = require('readline/promises');
const { stdin, stdout } = require('process');
const { query, pool } = require('../database');
const { hashPassword, isValidPassword } = require('../utils/password');

async function main() {
    const terminal = readline.createInterface({ input: stdin, output: stdout });
    try {
        const email = (await terminal.question('Planet account e-mail: ')).trim().toLowerCase();
        const password = await terminal.question('New password (at least 8 characters): ');
        if (!isValidPassword(password)) throw new Error('Password must be 8–72 bytes long.');

        const passwordHash = await hashPassword(password);
        const result = await query(
            'UPDATE planet SET password_hash = $1 WHERE LOWER(planet_email) = $2 RETURNING unique_planetname',
            [passwordHash, email]
        );
        if (!result.rows.length) throw new Error('No planet account was found for that e-mail.');
        await query('DELETE FROM app_session WHERE planet_id = $1', [result.rows[0].unique_planetname]);
        console.log(`Password updated for ${result.rows[0].unique_planetname}.`);
    } finally {
        terminal.close();
        await pool.end();
    }
}

main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
