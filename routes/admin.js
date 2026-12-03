const express = require('express');
const { updateStatusFromReports } = require('../services/reportStatus');
const { restrictUser } = require('../socket/chatSocket');

const REPORT_STATUSES = ['pending', 'approved', 'declined'];

module.exports = function (pool) {
    const router = express.Router();

    // GET  /groups
    router.get('/groups', async (req, res) => {
        try {
            const [rows] = await pool.execute(`
                SELECT g.delivery_id AS id,
                       g.restaurant,
                       g.location,
                       DATE_FORMAT(TIMESTAMP(g.delivery_date, g.delivery_time), '%Y-%m-%dT%H:%i:%s') AS delivery_time,
                       u.full_name AS creator_name,
                       u.email     AS creator_email,
                       COUNT(m.user_id) AS member_count,
                       GROUP_CONCAT(mu.full_name ORDER BY m.joined_at SEPARATOR ', ') AS member_names
                FROM delivery_groups g
                JOIN users u ON u.user_id = g.creator_id
                LEFT JOIN group_members m ON m.delivery_id = g.delivery_id
                LEFT JOIN users mu ON mu.user_id = m.user_id
                GROUP BY g.delivery_id, u.user_id
                ORDER BY g.delivery_date DESC, g.delivery_time DESC

            `);
            return res.json(rows);
        } catch (err) {
            console.error(err);
            return res.status(500).json({ error: 'server error' });
        }
    });


    // GET  /reports
    router.get('/reports', async (req, res) => {
        const status = req.query.status || 'pending';
        if (!REPORT_STATUSES.includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }

        try {
            const [rows] = await pool.execute(`
                SELECT r.report_id AS id,
                       r.status,
                       r.notes,
                       DATE_FORMAT(r.created_at, '%Y-%m-%dT%H:%i:%s') AS created_at,
                       g.restaurant,
                       reporter.full_name AS reporter_name,
                       reported.user_id   AS reported_user_id,
                       reported.full_name AS reported_name,
                       reported.email     AS reported_email,
                       reported.status    AS reported_status,
                       msg.content        AS message_content,
                       (SELECT COUNT(DISTINCT r2.reporter_id)
                          FROM reports r2
                         WHERE r2.reported_user_id = r.reported_user_id
                           AND r2.status = 'pending') AS pending_reporters
                FROM reports r
                JOIN users reporter        ON reporter.user_id = r.reporter_id
                JOIN users reported        ON reported.user_id = r.reported_user_id
                JOIN delivery_groups g     ON g.delivery_id    = r.delivery_id
                LEFT JOIN messages msg     ON msg.message_id   = r.message_id
                WHERE r.status = ?
                ORDER BY (reported.status = 'under_review') DESC, r.created_at ASC
            `, [status]);
            return res.json(rows);
        } catch (err) {
            console.error(err);
            return res.status(500).json({ error: 'server error' });
        }
    });

    // POST /reports/:id/approve   and   /reports/:id/decline

    async function decide(req, res, decision) {        // decision: 'approved' or 'declined'
        const reportId = Number(req.params.id);
        if (!Number.isInteger(reportId)) {
            return res.status(400).json({ error: 'Invalid report' });
        }

        const conn = await pool.getConnection();
        try {
            await conn.beginTransaction();

            // figuring out who was reported
            const [[report]] = await conn.execute(
                'SELECT reported_user_id FROM reports WHERE report_id = ?', [reportId]
            );
            if (!report) {
                await conn.rollback();
                return res.status(404).json({ error: 'Report not found' });
            }

            // lock reported user 
            await conn.execute(
                'SELECT status FROM users WHERE user_id = ? FOR UPDATE', [report.reported_user_id]
            );

            // mark the report if pending
            const [result] = await conn.execute(
                `UPDATE reports SET status = ?, reviewed_at = NOW()
                 WHERE report_id = ? AND status = 'pending'`,
                [decision, reportId]
            );
            if (result.affectedRows === 0) {
                await conn.rollback();
                return res.status(409).json({ error: 'This report was already reviewed' });
            }

            // update the user's account status
            if (decision === 'approved') {
                await conn.execute(
                    "UPDATE users SET status = 'blocked' WHERE user_id = ?", [report.reported_user_id]
                );
            } else {
                await updateStatusFromReports(conn, report.reported_user_id);
            }

            await conn.commit();
            if (decision === 'approved') {
                restrictUser(report.reported_user_id, 'blocked');
            }
            return res.json({ message: `Report ${decision}` });
        } catch (err) {
            await conn.rollback();
            console.error(err);
            return res.status(500).json({ error: 'server error' });
        } finally {
            conn.release();
        }
    }

    router.post('/reports/:id/approve', (req, res) => decide(req, res, 'approved'));
    router.post('/reports/:id/decline', (req, res) => decide(req, res, 'declined'));

    return router;
};