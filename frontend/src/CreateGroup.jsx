import React, { useState } from "react";


export default function CreateGroup({ token, onGroupCreated }) {
    const [restaurant, setRestaurant] = useState('');
    const [location, setLocation] = useState('');
    const [date, setDate] = useState('');
    const [time, setTime] = useState('');
    const [message, setMessage] = useState('');
    const [success, setSuccess] = useState(false);

    async function handleSubmit(e) {
        e.preventDefault();
        setMessage('');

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
                setSuccess(false);
                setMessage(data.error || "Couldn't create the group. Try again.");
                return;
            }

            setSuccess(true);
            setMessage("Group created!");
            // console.log(data.message, data.group);
            form.reset();
            if (onGroupCreated) {
                onGroupCreated();
            }
        } 
        
        catch (err) {
            console.error("Could not reach the server", err);
            setSuccess(false);
            setMessage("Can't reach the server. Please try again later.");
        }
    }

    return (
        <form onSubmit={handleSubmit}>
            <label htmlFor="restaurant">Restaurant</label>
            <input type="text" id="restaurant" name="restaurant"/>

            <label htmlFor="location">Pickup Location</label>
            <input type="text" id="location" name="location"/>

            <label htmlFor="date">Order Date</label>
            <input type="date" id="date" name="date"/>

            <label htmlFor="time">Order Time</label>
            <input type="time" id="time" name="time"/>

            <button type="submit">Create Group</button>
            {message && <p className={success ? "msg success" : "msg error"}>{message}</p>}
        </form>
    )
}