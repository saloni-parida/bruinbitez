import React, { useState } from "react";


export default function CreateGroup({ token }) {
    const [restaurant, setRestaurant] = useState('');
    const [location, setLocation] = useState('');
    const [date, setDate] = useState('');
    const [time, setTime] = useState('');

    async function handleSubmit(e) {
        e.preventDefault();

        const form = e.currentTarget;
        const formData = new FormData(form);
        const restaurant = formData.get("restaurant");
        const location = formData.get("location");
        const date = formData.get("date");
        const time = formData.get("time");

        console.log({ restaurant, location, date, time });

        try {
            const response = await fetch("/api/groups", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ restaurant, location, date, time }),
            });

            const data = await response.json();
            if (!response.ok) {
            alert(data.error); 
            return;
            }

            console.log(data.message, data.group);
            form.reset();
        } 
        
        catch (err) {
            console.error("Could not reach the server", err);
        }
    }

    return (
        <form onSubmit={handleSubmit}>
            <label>Restaurant</label>
            <input type="text" id="restaurant" name="restaurant"/>

            <label>Pickup Location</label>
            <input type="text" id="location" name="location"/>

            <label>Order Date</label>
            <input type="date" id="date" name="date"/>

            <label>Order Time</label>
            <input type="time" id="time" name="time"/>

            <button type="submit">Create Group</button>
        </form>
    )
}