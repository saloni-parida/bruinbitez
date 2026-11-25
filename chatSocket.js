const { Server } = require('socket.io');

let io;

function initChatSocket(server, pool) {
    io = new Server(server, {
        cors: { origin: 'http://localhost:5173' },
        maxHttpBufferSize: 1000
    });

    io.on('connection', (socket) => {
        // TODO: replace with the logged-in user once login sessions are merged
        const userId = Number(socket.handshake.auth.userId);
        if (!Number.isInteger(userId) || userId <= 0) {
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
                    'SELECT 1 FROM group_members WHERE delivery_id = ? AND user_id = ?',
                    [deliveryId, userId]
                );
                if (rows.length === 0) {
                    socket.emit('join_error', 'You are not a member of this group');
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