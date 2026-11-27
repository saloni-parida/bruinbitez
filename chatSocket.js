const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let io;

function initChatSocket(server, pool, jwtSecret) {
    io = new Server(server, {
        cors: { origin: 'http://localhost:5173' },
        maxHttpBufferSize: 1000
    });

    io.on('connection', (socket) => {
        let userId;
        try {
            userId = jwt.verify(socket.handshake.auth.token, jwtSecret).userId;
        } catch {
            socket.disconnect();
            return;
        }

        socket.on('join_group', async (deliveryId) => {
            
            deliveryId = Number(deliveryId);
            if (!Number.isInteger(deliveryId) || deliveryId <= 0) {
                socket.emit('join_error', 'Invalid group');
                return;
            }

            try {
                const [rows] = await pool.execute(
                    `SELECT 1 FROM group_members m
                     JOIN delivery_groups g ON g.delivery_id = m.delivery_id
                     WHERE m.delivery_id = ? AND m.user_id = ? AND g.completed_at IS NULL`,
                    [deliveryId, userId]
                );
                if (rows.length === 0) {
                    socket.emit('join_error', 'This group chat is unavailable');
                    return;
                }
                socket.join(`group-${deliveryId}`);
            } catch (err) {
                console.error(err);
                socket.emit('join_error', 'server error');
            }
        });
    });
    
}

function emitMessage(deliveryId, msg) {
    if (!io) return;
    io.to(`group-${deliveryId}`).emit('new_message', msg);
}

module.exports = {initChatSocket, emitMessage};