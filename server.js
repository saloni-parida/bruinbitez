const express = require('express');
const bcrypt = require('bcrypt');
const cors = require('cors');
const pool = require("./db");

//added new
const groupsRouter = require('./groups');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/groups', groupsRouter);
app.use('/api/groups', require('./joinGroups')(pool));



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

    //hash pass + insert
    const saltRounds = 10;
    try {
        const hash = await bcrypt.hash(password, saltRounds);
        const userId = await createUser(name, email, hash);
        return res.status(200).json(userId);
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json("email used");
        }
        console.error(err);

        return res.status(500).json("server error");
    }
});

// Story 4: view available delivery groups
app.use('/api/groups', require('./viewGroups')(pool));

app.listen(3000, () => {
    console.log("Express server listening on port 3000");
});
