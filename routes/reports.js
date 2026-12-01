const express = require('express');
const requireMember = require('../middleware/requireMember');
const { updateStatusFromReports } = require('../services/reportStatus');
const { restrictUser } = require('../socket/chatSocket');

module.exports = function (pool) {
    const router = express.Router();

    router.post('/:id/reports', requireMember(pool), async (req, res) => {
        const reporterId = req.userId;
        const deliveryId = req.deliveryId;      // set by requireMember

        // reading the input (amd cleaning)
        const reportedUserId = Number(req.body.reportedUserId);
        const messageId = req.body.messageId == null ? null : Number(req.body.messageId);
        const notes = typeof req.body.notes === 'string' && req.body.notes.trim() !== ''
            ? req.body.notes.trim()
            : null;

        // validation
        if (!Number.isInteger(reportedUserId)) {
            return res.status(400).json({ error: 'Choose a user to report.' });
        }
        if (reportedUserId === reporterId) {
            return res.status(400).json({ error: "You can't report yourself." });
        }
        if (messageId !== null && !Number.isInteger(messageId)) {
            return res.status(400).json({ error: 'Invalid message.' });
        }
        if (messageId === null && notes === null) {
            return res.status(400).json({ error: 'Select a message or add notes.' });
        }
        if (notes !== null && notes.length > 1000) {
            return res.status(400).json({ error: 'Notes must be 1000 characters or less.' });
        }

        try {
            // checking if the reported user in this group
            const [membership] = await pool.execute(
                'SELECT 1 FROM group_members WHERE delivery_id = ? AND user_id = ?',
                [deliveryId, reportedUserId]
            );
            if (membership.length === 0) {
                return res.status(400).json({ error: 'That user is not in this group.' });
            }

            // If a message was chosen: is it in this group, and did the reported user send it?
            if (messageId !== null) {
                const [msgRows] = await pool.execute(
                    'SELECT user_id FROM messages WHERE message_id = ? AND delivery_id = ?',
                    [messageId, deliveryId]
                );
                if (msgRows.length === 0 || msgRows[0].user_id !== reportedUserId) {
                    return res.status(400).json({ error: 'That message was not sent by this user in this group.' });
                }
            }
        } catch (err) {
            console.error(err);
            return res.status(500).json({ error: 'server error' });
        }
        
        

        const conn = await pool.getConnection();
        try {
            await conn.beginTransaction();

            // Lock the reported user's row until we commit
            const [[target]] = await conn.execute(
                'SELECT role, status FROM users WHERE user_id = ? FOR UPDATE',
                [reportedUserId]
            );
            if (target.role === 'admin') {
                await conn.rollback();
                return res.status(400).json({ error: "Admins can't be reported." });
            }

            // Has this reporter already reported this user, and is it still pending?
            const [existing] = await conn.execute(
                `SELECT 1 FROM reports
                 WHERE reporter_id = ? AND reported_user_id = ? AND status = 'pending'`,
                [reporterId, reportedUserId]
            );
            if (existing.length > 0) {
                await conn.rollback();
                return res.status(409).json({ error: "You've already reported this user. An admin will review it." });
            }

            const [result] = await conn.execute(
                `INSERT INTO reports (reporter_id, reported_user_id, delivery_id, message_id, notes)
                 VALUES (?, ?, ?, ?, ?)`,
                [reporterId, reportedUserId, deliveryId, messageId, notes]
            );

                        const newStatus = await updateStatusFromReports(conn, reportedUserId);

            await conn.commit();
            if (newStatus === 'under_review') {
                restrictUser(reportedUserId, newStatus);
            }
            return res.status(201).json({ message: 'Report submitted', reportId: result.insertId });
        } catch (err) {
            await conn.rollback();
            console.error(err);
            return res.status(500).json({ error: 'server error' });
        } finally {
            conn.release();
        }
    });

    return router;
};