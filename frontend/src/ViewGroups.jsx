import { useState } from "react";

export default function ViewGroups({ token }) {
    const [groups, setGroups] = useState([]);
    const [loaded, setLoaded] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function getGroups() {
        setLoading(true);
        setError("");
        try {
            const response = await fetch("http://localhost:3000/api/groups");
            if (!response.ok) {
                throw new Error("Could not load groups");
            }
            const data = await response.json();
            setGroups(data);
            setLoaded(true);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    
    async function joinGroup(deliveryId) {
        setError("");
        try {
            const response = await fetch(`/api/groups/${deliveryId}/join`, {
                method: "POST",
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error);
            }
            await getGroups(); // refresh the member counts
        } catch (err) {
            setError(err.message);
        }

    }

    return (
        <div>
            <button onClick={getGroups} disabled={loading}>
                {loading ? "Loading..." : "View Groups"}
            </button>
            {error && <p role="alert">{error}</p>}
            {!loading && loaded && (
                <div>
                    {groups.length === 0 && (
                        <p>No delivery groups are currently available.</p>
                    )}
                    {groups.map((group) => (
                        <div key={group.id}>
                            <h2>{group.restaurant}</h2>
                            <p>Drop-off location: {group.location}</p>
                            <p>Date: {new Date(group.delivery_time).toLocaleDateString()}</p>
                            <p>Time: {new Date(group.delivery_time).toLocaleTimeString(
                                [], { hour: "numeric", minute: "2-digit" }
                            )}</p>
                            <p>Members: {group.member_count}/6</p>
                            {group.is_full && <p>Full</p>}
                            <button onClick={() => joinGroup(group.id)} disabled={group.is_full}>
                                Join group
                            </button>

                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
