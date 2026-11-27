const express = require('express');
const requireMember = require('./requireMember');

module.exports = function (pool) {
    const router = express.Router();

    router.get('/:id/messages', requireMember(pool), async (req, res) => {
        try {
            const [rows] = await pool.execute(
                `SELECT m.message_id AS id,
                        m.delivery_id,
                        m.user_id,
                        u.full_name AS sender_name,
                        m.content,
                        DATE_FORMAT(m.sent_at, '%Y-%m-%dT%H:%i:%s') AS sent_at
                 FROM messages m
                 JOIN users u ON u.user_id = m.user_id
                 WHERE m.delivery_id = ?
                 ORDER BY m.sent_at ASC, m.message_id ASC`,
                [req.deliveryId]
            );
            return res.status(200).json(rows);
        } catch (err) {
            console.error(err);
            return res.status(500).json({ error: 'server error' });
        }
    });

    router.post('/:id/messages', requireMember(pool), async (req, res) => {
        const { content } = req.body;
        if (typeof content !== 'string' || content.trim() === '') {
            return res.status(400).json({ error: 'Message cannot be empty' });
        }
        if (content.length > 1000) {
            return res.status(400).json({ error: 'Message is too long (max 1000 characters)' });
        }
    });

    return router;
};