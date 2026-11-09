const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const pool = mysql.createPool({
    host: '127.0.0.1',
    user: 'root',
    password: '',
    database: 'userDB'
});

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

    //validate email
    const emailRegex = /^[a-zA-Z0-9.-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (emailRegex.test(email)) {
        console.log("email correct");
    }
    else {
        res.status(400).json("Enter a valid email address.");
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

app.listen(3000, () => {
    console.log("Express server listening on port 3000");
});
