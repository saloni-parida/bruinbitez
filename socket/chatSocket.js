const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let io;

function initChatSocket(server, pool, jwtSecret) {
    io = new Server(server, {
        cors: { origin: 'http://localhost:5173' },
        maxHttpBufferSize: 1000
    });

    // Runs before every connection is accepted 
    io.use(async (socket, next) => {
        let userId;
        try {
            userId = jwt.verify(socket.handshake.auth.token, jwtSecret).userId;
        } catch {
            return next(new Error('unauthorized'));
        }

        try {
            const [[user]] = await pool.execute(
                'SELECT status FROM users WHERE user_id = ?', [userId]
            );
            if (!user || user.status !== 'active') {
                return next(new Error('account_restricted'));
            }
        } catch (err) {
            console.error(err);
            return next(new Error('server error'));
        }

        socket.data.userId = userId;
        next();
    });

    io.on('connection', (socket) => {
        const userId = socket.data.userId;
        socket.join(`user-${userId}`);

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

function restrictUser(userId, status) {
    if (!io) return;
    io.to(`user-${userId}`).emit('account_restricted');
    io.in(`user-${userId}`).disconnectSockets(true);
}

module.exports = { initChatSocket, emitMessage, restrictUser };

// // [GenAI Use] Prompt: "Role: backend developer proficient in Node.js, Socket.IO and mysql2. Context: My Express app (CommonJS, mysql2/promise pool) has a group chat where users belong to delivery groups (table group_members with delivery_id and user_id); the React app runs on localhost:5173. Task: Write an initChatSocket(server, pool) function that attaches Socket.IO to my existing http server, reads the userId from the handshake as a number and disconnects if it isn't a positive integer (temporary, mark with a TODO), and handles a 'join_group' event that converts deliveryId to a number, emits 'join_error' 'Invalid group' if it isn't a positive integer, and checks group_members before joining the group's room. Criteria: CORS for the React app, 1000-byte message limit, on DB failure log the error and emit 'join_error' 'server error', keep it minimal."

// // [GenAI Use] LLM Response Start
// const { Server } = require('socket.io');

// function initChatSocket(server, pool) {
//   const io = new Server(server, {
//     cors: { origin: 'http://localhost:5173' },
//     maxHttpBufferSize: 1000,
//   });

//   io.on('connection', (socket) => {
//     // TODO: temporary — replace with the session user once login sessions are merged
//     const userId = Number(socket.handshake.auth.userId);
//     if (!Number.isInteger(userId) || userId <= 0) {
//       socket.disconnect();
//       return;
//     }

//     socket.on('join_group', async (deliveryId) => {
//       deliveryId = Number(deliveryId);
//       if (!Number.isInteger(deliveryId) || deliveryId <= 0) {
//         socket.emit('join_error', 'Invalid group');
//         return;
//       }

//       try {
//         const [rows] = await pool.query(
//           'SELECT 1 FROM group_members WHERE delivery_id = ? AND user_id = ? LIMIT 1',
//           [deliveryId, userId]
//         );
//         if (rows.length === 0) {
//           socket.emit('join_error', 'Not a member');
//           return;
//         }
//         socket.join(`delivery:${deliveryId}`);
//       } catch (err) {
//         console.error(err);
//         socket.emit('join_error', 'server error');
//       }
//     });
//   });

//   return io;
// }

// module.exports = { initChatSocket };
// // [GenAI Use] LLM Response End

// // [GenAI Use] Reflection: I read through the generated code and understood how it works: Socket.IO attaches to the http server with CORS and a 1000-byte limit, userId and deliveryId are validated as positive integers, and the database membership check runs before the socket joins the room, with DB errors logged and reported as 'server error'. I made several changes to fit our project. I moved io to module level and added an emitMessage() export so our REST routes can broadcast new messages to a group room. I switched pool.query to pool.execute for prepared statements and renamed rooms to group-<id> to match our convention. I also made the not-a-member error message clearer. 