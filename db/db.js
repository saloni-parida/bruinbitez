const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: '127.0.0.1',
    socketPath: process.env.MYSQL_SOCKET_PATH,
    user: 'root',
    password: '',
    database: 'userDB'
});

module.exports = pool;