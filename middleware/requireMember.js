// Middleware: only lets the request through if the user is a member of group :id
// 404 = group doesn't exist, 403 = user isn't a member
module.exports = function (pool, { openChat = false } = {}) {
    return async function requireMember(req, res, next) {
        const deliveryId = Number(req.params.id);
        if (!Number.isInteger(deliveryId)) {
            return res.status(400).json({ error: 'Invalid group' });
        }

        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({ error: 'Not logged in' });
        }

        try {
            const [rows] = await pool.execute(
                `SELECT m.user_id AS member_id, g.completed_at
                 FROM delivery_groups g
                 LEFT JOIN group_members m
                   ON m.delivery_id = g.delivery_id AND m.user_id = ?
                 WHERE g.delivery_id = ?`,
                [userId, deliveryId]
            );

            if (rows.length === 0) {
                return res.status(404).json({ error: 'Group not found' });
            }
            if (rows[0].member_id === null) {
                return res.status(403).json({ error: 'You are not a member of this group' });
            }

            if (openChat && rows[0].completed_at) {
                return res.status(410).json({ error: 'This group chat is closed' });
            }

            req.deliveryId = deliveryId;
            next();
        } catch (err) {
            console.error(err);
            return res.status(500).json({ error: 'server error' });
        }
    };
};