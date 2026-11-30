const express = require('express');
const bcrypt = require('bcrypt');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const pool = require("./db/db");
const http = require('http');
const {initChatSocket} = require('./socket/chatSocket');

//added new
const groupsRouter = require('./routes/groups');


const app = express();
app.use(cors());
app.use(express.json());
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
    console.error("Missing JWT_SECRET in .env");
    process.exit(1);
}

app.use('/api', (req, res, next) => {
    const authorization = req.get('Authorization');
    if (authorization) {
        const match = /^Bearer (\S+)$/i.exec(authorization);
        if (!match) {
            return res.status(401).json({ error: 'Invalid authorization header' });
        }
        try {
            const payload = jwt.verify(match[1], jwtSecret, { algorithms: ['HS256'] });
            req.userId = payload.userId;
        } catch {
            return res.status(401).json({ error: 'Invalid or expired login token' });
        }
    }
    next();
});

app.use('/api', async (req, res, next) => {
    if (!req.userId) return next();    //if they are not a user
    try {
        const [rows] = await pool.execute(
            'SELECT role, status FROM users WHERE user_id = ?', [req.userId]
        );
        if (rows.length === 0) return res.status(401).json({ error: 'User not found' });

        req.userRole = rows[0].role;
        req.userStatus = rows[0].status;

        if (req.path === '/me') 
            return next();  
        if (rows[0].status !== 'active') { //dealing with restricted users
            return res.status(403).json({ error: 'account_restricted', status: rows[0].status });
        }
        next();
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'server error' });
    }
});

app.get('/api/me', async (req, res) => {
    if (!req.userId) return res.status(401).json({ error: 'Not logged in' });
    const [rows] = await pool.execute(
        'SELECT user_id AS userId, full_name AS name, role, status FROM users WHERE user_id = ?',
        [req.userId]
    );
    res.json(rows[0]);
});

app.use('/api/groups', groupsRouter);
app.use('/api/groups', require('./routes/joinGroups')(pool));



//create db entry
async function createUser(name, email, hash) {
    try {
        const [result] = await pool.execute(
            'INSERT INTO users (full_name, email, password) VALUES (?, ?, ?)',
            [name, email, hash]
        );
        console.log('Insert ID:', result.insertId);
        return result.insertId;
    } catch (err) {
        console.log(err.code);
        throw err;
    }    
}

//fetch user
async function fetchUser(email) {
    try {
        const [row] = await pool.execute(
            'SELECT * FROM users WHERE email = ?',
            [email]
        );

        if (row.length === 0) {
            return null;
        }
        return row;
    } catch (err) {
        console.log(err.code);
        throw err;
    }
}

app.post('/signup', async (req, res) => {
    const { name, email, password } = req.body;
    
    //check non empty string and not null
    if (typeof name !== 'string' || name.trim() === '') {
        res.status(400).json("Enter your first and last name (letters only).");
        return;
    }
    if (typeof email !== 'string' || email.trim() === '') {
        res.status(400).json("Enter a valid email address.");
        return;
    }
    if (typeof password !== 'string' || password.trim() === '') {
        res.status(400).json("Password doesn't meet the requirements.");
        return;
    }

    //validate email (ucla only)
    const emailRegex = /^[a-zA-Z0-9.-]+@(g\.)?ucla\.edu$/;
    if (emailRegex.test(email)) {
        console.log("email correct");
    }
    else {
        res.status(400).json("Enter a valid UCLA email address.");
        return;
    }

    //validate name
    const nameRegex = /^[a-zA-Z]+\s[a-zA-Z]+$/;
    if (nameRegex.test(name)) {
        console.log("name correct");
    }
    else {
        res.status(400).json("Enter your first and last name (letters only).");
        return;
    }

    //validate pass
    const passRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@.#$!%*?&])[A-Za-z\d@.#$!%*?&]{8,15}$/;
    if (passRegex.test(password)) {
        console.log("pass correct");
    }
    else {
        res.status(400).json("Password doesn't meet the requirements.");
        return;
    }

    //hash pass + insert
    const saltRounds = 10;
    try {
        const hash = await bcrypt.hash(password, saltRounds);
        const userId = await createUser(name, email, hash);
        return res.status(200).json(userId);
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json("An account with that email already exists.");
        }
        console.error(err);

        return res.status(500).json("Something went wrong. Try again.");
    }
});

// Story 4: view available delivery groups
app.use('/api/groups', require('./routes/viewGroups')(pool));

// Group chat: get messages for a group
app.use('/api/groups', require('./routes/messages')(pool));
app.use('/api/groups', require('./routes/completeOrder')(pool));

// Reports: submit a report from a group chat
app.use('/api/groups', require('./routes/reports')(pool));
app.use('/api/admin', require('./middleware/requireAdmin'), require('./routes/admin')(pool));

// Savings tracker: shared orders and estimated savings for the logged-in user
app.use('/api/me', require('./routes/savings')(pool));

// Admin: view all groups and review reports
const requireAdmin = require('./requireAdmin');
app.use('/api/admin', requireAdmin, require('./admin')(pool));

//login functionality
app.post('/login', async (req, res) => {
    const {email, password} = req.body;
    if (typeof email !== 'string' || email.trim() === '') {
        res.status(400).json("Enter a valid email address.");
        return;
    }
    if (typeof password !== 'string' || password.trim() === '') {
        res.status(400).json("Empty");
        return;
    }
    //validate email
    const emailRegex = /^[a-zA-Z0-9.-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (emailRegex.test(email)) {
        console.log("email correct");
    }
    else {
        res.status(400).json("Enter a valid email address.");
        return;
    }
    try {
        const user = await fetchUser(email);
        if (!user) {
            return res.status(401).json('Invalid credentials');
        }
        const isMatch = await bcrypt.compare(password, user[0].password);
        if (isMatch) {
            const token = jwt.sign({ userId: user[0].user_id }, jwtSecret, { expiresIn: '2h' });
            return res.status(200).json({ token, role: user[0].role, status: user[0].status });
        } 
        else {
            res.status(401).json('Invalid credentials');
        }
    } catch (error) {
        console.error(error);
        return res.status(500).json("Something went wrong. Try again.");
    }
}) 

const server = http.createServer(app);
initChatSocket(server, pool, jwtSecret);

server.listen(3000, () => {
    console.log("Express server listening on port 3000");
});
