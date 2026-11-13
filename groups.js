const express = require("express");
const pool = require("./db");
const TESTER_ID = 1;

const router = express.Router();

router.post("/", async (req, res) => {
    const { restaurant, location, date, time } = req.body;

    // Check if all fields are provided
    if (!restaurant || !location || !date || !time) {
        return res.status(400).json({
            error: "All fields are required"
        });
    }

    // Check if restaurant and location are valid
    if (
        typeof restaurant !== "string" ||
        typeof location !== "string" ||
        restaurant.trim() === "" ||
        location.trim() === ""
    ) {
        return res.status(400).json({
            error: "Invalid restaurant or location"
        });
    }

    // Check if the date and time are valid
    if (
        typeof date !== "string" ||
        typeof time !== "string"
    ) {
        return res.status(400).json({
            error: "Invalid date or time"
        });
    }

    const deliveryTime = new Date(`${date}T${time}`);

    if (
        !Number.isFinite(deliveryTime.getTime()) ||
        deliveryTime <= new Date()
    ) {
        return res.status(400).json({
            error: "Please select a valid future date and time"
        });
    }

    try {
        const [result] = await pool.query(
            "INSERT INTO delivery_groups (creator_id, restaurant, location, delivery_date, delivery_time) VALUES (?, ?, ?, ?, ?)",
            [TESTER_ID, restaurant.trim(), location.trim(), date, time]
        );

        await pool.query(
            "INSERT INTO group_members (delivery_id, user_id) VALUES (?, ?)",
            [result.insertId, TESTER_ID]
        );

        return res.status(201).json({
            message: "Group created",
            group: { id: result.insertId, restaurant: restaurant.trim(), location: location.trim(), date, time },
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: "Could not save group" });
    }
});

module.exports = router;