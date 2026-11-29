require('dotenv').config();
const crypto = require('crypto');
const express = require('express');
const { Pool } = require('pg');
const app = express();

const adminApiToken = process.env.ADMIN_API_TOKEN;
if (!adminApiToken || Buffer.byteLength(adminApiToken, 'utf8') < 32 || /\s/u.test(adminApiToken)) {
    throw new Error('ADMIN_API_TOKEN must be a whitespace-free secret of at least 32 bytes');
}

const expectedAdminTokenDigest = crypto.createHash('sha256').update(adminApiToken, 'utf8').digest();

function rejectUnauthorized(res) {
    res.set('WWW-Authenticate', 'Bearer realm="postgres-rest-proxy"');
    return res.status(401).json({ error: 'Unauthorized' });
}

function requireAdminAuthentication(req, res, next) {
    const authorization = req.get('authorization');
    const match = typeof authorization === 'string'
        ? /^Bearer ([^\s]+)$/i.exec(authorization)
        : null;

    if (!match) {
        return rejectUnauthorized(res);
    }

    const suppliedTokenDigest = crypto.createHash('sha256').update(match[1], 'utf8').digest();
    if (!crypto.timingSafeEqual(suppliedTokenDigest, expectedAdminTokenDigest)) {
        return rejectUnauthorized(res);
    }

    return next();
}

app.use(requireAdminAuthentication);
app.use(express.json());

const pool = new Pool({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    port: process.env.DB_PORT || 5432,
});

app.post('/query', async (req, res) => {
    try {
        const result = await pool.query(req.body.sql);
        const response = {
            records: result.rows,
            rowsAffected: result.rowCount,
            fields: result.fields
        };
        res.json(response);
    } catch (err) {
        res.status(500).send(err.message);
    }
});

app.get('/test-db', async (req, res) => {
    try {
        const result = await pool.query('SELECT table_name FROM information_schema.tables WHERE table_schema = \'public\';');
        res.json(result.rows);
    } catch (err) {
        res.status(500).send(err.message);
    }
});

const PORT = process.env.PORT || 5479;
const PROXY_HOST = process.env.PROXY_HOST || '127.0.0.1';
app.listen(PORT, PROXY_HOST, () => console.log(`PostgreSQL REST proxy running at http://${PROXY_HOST}:${PORT}`));
