const SUSPEND_THRESHOLD = 2;


async function updateStatusFromReports(conn, userId) {
    const [[user]] = await conn.execute(
        'SELECT status FROM users WHERE user_id = ?', [userId]
    );
    if (!user) 
        return null;
    if (user.status === 'blocked') return 'blocked';   // never undo a block

    //ensuring a person can make a report only once per person
    const [[{ n }]] = await conn.execute(
        `SELECT COUNT(DISTINCT reporter_id) AS n
         FROM reports
         WHERE reported_user_id = ? AND status = 'pending'`,
        [userId]
    );

    const newStatus = n >= SUSPEND_THRESHOLD ? 'under_review' : 'active';
    if (newStatus !== user.status) {
        await conn.execute('UPDATE users SET status = ? WHERE user_id = ?', [newStatus, userId]);
    }
    return newStatus;
}

module.exports = { updateStatusFromReports, SUSPEND_THRESHOLD };