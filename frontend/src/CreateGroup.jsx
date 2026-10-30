import React, { useState } from "react";


export default function CreateGroup() {
    const [restaurant, setRestaurant] = useState('');
    const [location, setLocation] = useState('');
    const [date, setDate] = useState('');
    const [time, setTime] = useState('');

    async function handleSubmit(e) {
        e.preventDefault();

        const formData = new FormData(e.target);
        const restaurant = formData.get("restaurant");
        const location = formData.get("location");
        const date = formData.get("date");
        const time = formData.get("time");

        console.log({ restaurant, location, date, time });

        try {
            const response = await fetch("http://localhost:3000/api/groups", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ restaurant, location, date, time }),
            });

            const data = await response.json();
            if (!response.ok) {
            alert(data.error); 
            return;
            }

            console.log(data.message, data.group);
        } 
        
        catch (err) {
            console.error("Could not reach the server", err);
        }
    }

    return (
        <form onSubmit={handleSubmit}>
            <label>Restaurant</label>
            <input type="text" id="restaurant" name="restaurant"/>

            <label>Location</label>
            <input type="text" id="location" name="location"/>

            <label>Date</label>
            <input type="date" id="date" name="date"/>

            <label>Time</label>
            <input type="time" id="time" name="time"/>

            <button type="submit">Create Group</button>
        </form>
    )
}