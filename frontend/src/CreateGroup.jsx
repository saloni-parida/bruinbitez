import { useState } from "react";

// [GenAI Use] Prompt: "Role: React beginner. Task: Show the most basic form component with four fields (restaurant, location, date, time) that just console.logs the values on submit. Criteria: Absolute minimum scaffolding, nothing else."
// [GenAI Use] LLM Response Start

// export default function CreateGroup() {
//   const [x, setX] = useState("");

//   function handleSubmit(e) {
//     e.preventDefault();
//     console.log(restaurant, location, date, time);
//   }

//   return (
//     <form onSubmit={handleSubmit}>
//       <input value={x} onChange={(e) => setX(e.target.value)} />
//       <button type="submit">Submit</button>
//     </form>
//   );
// }

// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: This was only a starting skeleton. This code was used below but it was scattered across several lines so I thought it would be better to just comment out the starting skeleton code. I replaced the controlled inputs with FormData, added the real POST to /api/groups, handled success and error messages, and connected onGroupCreated so the rest of the page could refresh. The skeleton was very useful though because I was very lost as to how to start so this helped me work on the feature. 

export default function CreateGroup({ token, onGroupCreated }) {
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