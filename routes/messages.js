const express = require('express');
const requireMember = require('../middleware/requireMember');
const { emitMessage } = require('../socket/chatSocket');

module.exports = function (pool) {
    const router = express.Router();

    router.get('/:id/messages', requireMember(pool, { openChat: true }), async (req, res) => {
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

    router.post('/:id/messages', requireMember(pool, { openChat: true }), async (req, res) => {
        const { content } = req.body;
        if (typeof content !== 'string' || content.trim() === '') {
            return res.status(400).json({ error: 'Message cannot be empty' });
        }
        if (content.length > 1000) {
            return res.status(400).json({ error: 'Message is too long (max 1000 characters)' });
        }

        let conn;
        try {
            conn = await pool.getConnection();
            await conn.beginTransaction();
            const [[group]] = await conn.execute(
                'SELECT completed_at FROM delivery_groups WHERE delivery_id = ? FOR UPDATE',
                [req.deliveryId]
            );
            if (!group || group.completed_at) {
                return res.status(410).json({ error: 'This group chat is closed' });
            }

            const [result] = await conn.execute(
                'INSERT INTO messages (delivery_id, user_id, content) VALUES (?, ?, ?)',
                [req.deliveryId, req.userId, content]
            );

            const [rows] = await conn.execute(
                `SELECT m.message_id id,
                        m.delivery_id,
                        m.user_id,
                        u.full_name sender_name,
                        m.content,
                        DATE_FORMAT(m.sent_at, '%Y-%m-%dT%H:%i:%s') sent_at
                 FROM messages m
                 JOIN users u ON u.user_id = m.user_id
                 WHERE m.message_id = ?`,
                [result.insertId]
            );
            await conn.commit();
            emitMessage(req.deliveryId, rows[0]);
            return res.status(201).json(rows[0]);
        } catch (err) {
            console.error(err);
            return res.status(500).json({ error: 'server error' });
        } finally {
            if (conn) {
                await conn.rollback().catch(() => {});
                conn.release();
            }
        }
    });

    return router;
};