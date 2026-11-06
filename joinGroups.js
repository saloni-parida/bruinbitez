const express = require('express');

const MAX_MEMBERS = 6;
const TESTER_ID = 2; 

module.exports = function (pool) {
    const router = express.Router();

    router.post('/:deliveryId/join', async (req, res) => {
        const deliveryId = Number(req.params.deliveryId);
        if (!Number.isInteger(deliveryId)) {
            return res.status(400).json({ error: 'Invalid group' });
        }

        let conn;

        try {
            conn = await pool.getConnection();
            await conn.beginTransaction();

            const [groups] = await conn.execute(
                `SELECT TIMESTAMP(delivery_date, delivery_time) > NOW() AS is_upcoming
                 FROM delivery_groups WHERE delivery_id = ? FOR UPDATE`,
                [deliveryId]
            );

            if (groups.length === 0) {
                return res.status(404).json({ error: 'Group not found' });
            }
            if (!groups[0].is_upcoming) {
                return res.status(400).json({ error: 'This delivery has already passed' });
            }

            const [counts] = await conn.execute(
                'SELECT COUNT(*) AS member_count FROM group_members WHERE delivery_id = ?',
                [deliveryId]
            );
            if (counts[0].member_count >= MAX_MEMBERS) {
                return res.status(409).json({ error: 'This group is full. Please create another group or join a new one. ' });
            }

            await conn.execute(
                'INSERT INTO group_members (delivery_id, user_id) VALUES (?, ?)',
                [deliveryId, TESTER_ID]
            );

            await conn.commit();
            return res.status(201).json({ message: 'Joined group' });

        } catch (err) {
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({ error: 'You already joined this group' });
            }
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