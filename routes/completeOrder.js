const express = require('express');

module.exports = function (pool) {
    const router = express.Router();

    router.post('/:id/complete', async (req, res) => {
        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({ error: 'Not logged in' });
        }

        const deliveryId = Number(req.params.id);
        if (!Number.isSafeInteger(deliveryId) || deliveryId < 1) {
            return res.status(400).json({ error: 'Invalid group' });
        }

        let conn;
        try {
            conn = await pool.getConnection();
            await conn.beginTransaction();

            const [[group]] = await conn.execute(
                'SELECT completed_at, creator_id FROM delivery_groups WHERE delivery_id = ? FOR UPDATE',
                [deliveryId]
            );
            if (!group) {
                return res.status(404).json({ error: 'Group not found' });
            }

            const [members] = await conn.execute(
                'SELECT user_id, completed_at FROM group_members WHERE delivery_id = ? FOR UPDATE',
                [deliveryId]
            );
            const member = members.find(member => member.user_id === userId);
            if (!member) {
                return res.status(403).json({ error: 'You are not a member of this group' });
            }

            if (group.creator_id === userId && !member.completed_at) {
                const deliveryFee = Number(req.body?.deliveryFee);

                if (req.body?.deliveryFee === undefined || req.body?.deliveryFee === '' || !Number.isFinite(deliveryFee)
                    || deliveryFee < 0 || deliveryFee > 9999.99) {
                    return res.status(400).json({ error: 'Enter a valid delivery fee.' });
                }

                await conn.execute(
                    'UPDATE delivery_groups SET delivery_fee = ? WHERE delivery_id = ?',
                    [deliveryFee, deliveryId]
                );
            }

            if (!member.completed_at) {
                await conn.execute(
                    'UPDATE group_members SET completed_at = NOW() WHERE delivery_id = ? AND user_id = ?',
                    [deliveryId, userId]
                );
            }

            const completed = members.every(member => member.completed_at || member.user_id === userId);
            if (completed && !group.completed_at) {
                await conn.execute('UPDATE delivery_groups SET completed_at = NOW() WHERE delivery_id = ?', [deliveryId]);
                await conn.execute('DELETE FROM messages WHERE delivery_id = ?', [deliveryId]);
            }

            await conn.commit();
            return res.json({ completed });
        } catch (err) {
            console.error(err);
            return res.status(500).json({ error: 'Could not complete order' });
        } finally {
            if (conn) {
                await conn.rollback().catch(() => {});
                conn.release();
            }
        }
    });

    return router;
};