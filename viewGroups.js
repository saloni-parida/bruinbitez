const express = require('express');

const MAX_MEMBERS = 6;

// We pass in the database pool from server.js so this file can run queries
module.exports = function (pool) {
    const router = express.Router();

    // GET /api/groups: list upcoming groups, soonest first
    router.get('/', async (req, res) => {
        try {
            const [rows] = await pool.execute(`
                SELECT g.id,
                       g.restaurant,
                       g.location,
                       DATE_FORMAT(g.delivery_time, '%Y-%m-%dT%H:%i:%s') AS delivery_time,
                       COUNT(m.user_id) AS member_count
                FROM delivery_groups g
                LEFT JOIN group_members m ON m.group_id = g.id
                WHERE g.delivery_time > NOW()
                GROUP BY g.id
                ORDER BY g.delivery_time ASC
            `);

            const groups = rows.map(group => ({
                ...group,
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