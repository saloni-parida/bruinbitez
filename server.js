const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

const app = express();
app.use(express.json());

const pool = mysql.createPool({
    host: '127.0.0.1',
    user: 'root',
    password: '',
    database: 'userDB'
});

app.post('/signup', async (req, res) => {
    const { name, email, password } = req.body;
    
    //check non empty string and not null
    if (typeof name !== 'string' || name.trim() === '') {
        res.status(400).json("error name");
        return;
    }
    if (typeof email !== 'string' || email.trim() === '') {
        res.status(400).json("error email");
        return;
    }
    if (typeof password !== 'string' || password.trim() === '') {
        res.status(400).json("error pass");
        return;
    }

    //validate email
    const emailRegex = /^[a-zA-Z0-9.-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (emailRegex.test(email)) {
        console.log("email correct");
    }
    else {
        res.status(400).json("error email");
        return;
    }
    //res.status(200).json("success");
    console.log(name, email, password);

    //validate name
    const nameRegex = /^[a-zA-Z]+\s[a-zA-Z]+$/;
    if (nameRegex.test(name)) {
        console.log("name correct");
    }
    else {
        res.status(400).json("error name");
        return;
    }

    //validate pass
    const passRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@.#$!%*?&])[A-Za-z\d@.#$!%*?&]{8,15}$/;
    if (passRegex.test(password)) {
        console.log("pass correct");
    }
    else {
        res.status(400).json("error pass");
        return;
    }

    //hash pass
    const saltRounds = 10;
    const hash = await bcrypt.hash(password, saltRounds);
});

app.listen(3000, () => {
    console.log("Express server listening on port 3000");
});
