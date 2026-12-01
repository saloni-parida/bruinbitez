const express = require('express');

const MAX_MEMBERS = 6;

// We pass in the database pool from server.js so this file can run queries
module.exports = function (pool) {
    const router = express.Router();

    // GET /api/groups: list upcoming groups, soonest first
    router.get('/', (req, res) => listGroups(req, res));

    router.get('/mine', (req, res) => {
        if (!req.userId) {
            return res.status(401).json({ error: 'Not logged in' });
        }

        return listGroups(req, res, true);
    });

    async function listGroups(req, res, mineOnly = false) {
        try {
            const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';
            const [rows] = await pool.execute(`
                SELECT g.delivery_id AS id,
                       g.restaurant,
                       g.location,
                       DATE_FORMAT(TIMESTAMP(g.delivery_date, g.delivery_time), '%Y-%m-%dT%H:%i:%s') AS delivery_time,
                       g.creator_id = ? AS is_creator,
                       COUNT(m.user_id) AS member_count,
                       COUNT(CASE WHEN m.user_id = ? THEN 1 END) AS viewer_membership_count
                FROM delivery_groups g
                LEFT JOIN group_members m ON m.delivery_id = g.delivery_id
                WHERE g.completed_at IS NULL
                  AND (? OR TIMESTAMP(g.delivery_date, g.delivery_time) > NOW())
                  AND (? = '' OR g.restaurant LIKE ? OR g.location LIKE ?)
                GROUP BY g.delivery_id
                HAVING member_count > 0
                   AND (? = FALSE OR viewer_membership_count > 0)
                ORDER BY g.delivery_date ASC, g.delivery_time ASC
                `, [req.userId ?? null, req.userId ?? null, mineOnly, search, `%${search}%`, `%${search}%`, mineOnly]);

            const groups = rows.map(({ viewer_membership_count, ...group }) => ({
                ...group,
                is_creator: Boolean(group.is_creator),
                is_member: viewer_membership_count > 0,
                is_full: group.member_count >= MAX_MEMBERS
            }));

            return res.status(200).json(groups);
        } catch (err) {
            console.error(err);
            return res.status(500).json({ error: 'server error' });
        }
    }

    return router;
};