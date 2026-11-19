const express = require('express');

const MAX_MEMBERS = 6;

// We pass in the database pool from server.js so this file can run queries
module.exports = function (pool) {
    const router = express.Router();

    // GET /api/groups: list upcoming groups, soonest first
    router.get('/', async (req, res) => {
        try {
            const [rows] = await pool.execute(`
                SELECT g.delivery_id AS id,
                       g.restaurant,
                       g.location,
                       DATE_FORMAT(TIMESTAMP(g.delivery_date, g.delivery_time), '%Y-%m-%dT%H:%i:%s') AS delivery_time,
                       COUNT(m.user_id) AS member_count,
                       COUNT(CASE WHEN m.user_id = ? THEN 1 END) AS viewer_membership_count
                FROM delivery_groups g
                LEFT JOIN group_members m ON m.delivery_id = g.delivery_id
                WHERE TIMESTAMP(g.delivery_date, g.delivery_time) > NOW()
                GROUP BY g.delivery_id
                ORDER BY g.delivery_date ASC, g.delivery_time ASC
            `, [req.userId ?? null]);

            const groups = rows.map(({ viewer_membership_count, ...group }) => ({
                ...group,
                is_member: viewer_membership_count > 0,
                is_full: group.member_count >= MAX_MEMBERS
            }));

            return res.status(200).json(groups);
        } catch (err) {
            console.error(err);
            return res.status(500).json({ error: 'server error' });
        }
    });

    return router;
};