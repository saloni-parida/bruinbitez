const express = require("express");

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

    return res.status(200).json({
        message: "Group information validated successfully",
        group: {
            restaurant: restaurant.trim(),
            location: location.trim(),
            date,
            time
        }
    });
});

module.exports = router;