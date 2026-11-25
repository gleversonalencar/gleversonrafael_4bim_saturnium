const bcrypt = require('bcrypt');

const BCRYPT_ROUNDS = 12;

function isValidPassword(password) {
    return typeof password === 'string' && password.length >= 8 && Buffer.byteLength(password, 'utf8') <= 72;
}

function hashPassword(password) {
    if (!isValidPassword(password)) {
        return Promise.reject(new Error('Password must be 8–72 bytes long.'));
    }
    return bcrypt.hash(password, BCRYPT_ROUNDS);
}

function verifyPassword(password, storedHash) {
    if (!isValidPassword(password) || typeof storedHash !== 'string' ||
        !/^\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}$/.test(storedHash)) {
        return Promise.resolve(false);
    }
    return bcrypt.compare(password, storedHash).catch(() => false);
}

module.exports = { hashPassword, verifyPassword, isValidPassword };
