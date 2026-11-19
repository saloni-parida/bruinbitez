const express = require("express");
const pool = require("./db");

const router = express.Router();

router.post("/", async (req, res) => {
    const userId = req.userId;
    if (!userId) {
        return res.status(401).json({ error: "Not logged in" });
    }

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

    let conn;
    try {
        conn = await pool.getConnection();
        await conn.beginTransaction();

        const [result] = await conn.query(
            "INSERT INTO delivery_groups (creator_id, restaurant, location, delivery_date, delivery_time) VALUES (?, ?, ?, ?, ?)",
            [userId, restaurant.trim(), location.trim(), date, time]
        );

        await conn.query(
            "INSERT INTO group_members (delivery_id, user_id) VALUES (?, ?)",
            [result.insertId, userId]
        );

        await conn.commit();
        return res.status(201).json({
            message: "Group created",
            group: { id: result.insertId, restaurant: restaurant.trim(), location: location.trim(), date, time },
        });
    } catch (err) {
        if (conn) {
            await conn.rollback().catch(console.error);
        }
        console.error(err);
        return res.status(500).json({ error: "Could not save group" });
    } finally {
        if (conn) {
            conn.release();
        }
    }
});

router.delete("/:deliveryId/membership", async (req, res) => {
    const userId = req.userId;
    if (!userId) {
        return res.status(401).json({ error: "Not logged in" });
    }

    const deliveryId = Number(req.params.deliveryId);
    if (!Number.isSafeInteger(deliveryId) || deliveryId < 1) {
        return res.status(400).json({ error: "Invalid group" });
    }

    try {
        await pool.execute(
            "DELETE FROM group_members WHERE delivery_id = ? AND user_id = ?",
            [deliveryId, userId]
        );
        return res.status(204).end();
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: "Could not leave group" });
    }
});

module.exports = router;
