const express = require('express');

// GET /api/me/summary: how many shared orders the user completed and how much they saved
module.exports = function (pool) {
    const router = express.Router();

    router.get('/summary', async (req, res) => {
        if (!req.userId) {
            return res.status(401).json({ error: 'Not logged in' });
        }

        try {
            const [[summary]] = await pool.execute(`
                SELECT COUNT(*) AS shared_orders,
                       COALESCE(SUM(g.delivery_fee - g.delivery_fee / sizes.member_count), 0) AS estimated_savings
                FROM group_members m
                JOIN delivery_groups g ON g.delivery_id = m.delivery_id
                JOIN (
                    SELECT delivery_id, COUNT(*) AS member_count
                    FROM group_members
                    GROUP BY delivery_id
                ) sizes ON sizes.delivery_id = m.delivery_id
                WHERE m.user_id = ?
                  AND g.completed_at IS NOT NULL
                  AND sizes.member_count > 1
            `, [req.userId]);

            return res.json({
                sharedOrders: Number(summary.shared_orders),
                estimatedSavings: Number(Number(summary.estimated_savings).toFixed(2))
            });
        } catch (err) {
            console.error(err);
            return res.status(500).json({ error: 'server error' });
        }
    });

    return router;
};