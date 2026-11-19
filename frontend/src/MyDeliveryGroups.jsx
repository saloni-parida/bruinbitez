import { useState } from "react";

export default function MyDeliveryGroups({ token }) {
    const [groups, setGroups] = useState(null);
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function loadGroups() {
        setLoading(true);
        setError("");
        setGroups(null);
        setSelectedGroup(null);
        try {
            const response = await fetch("/api/groups/mine", {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || "Could not load your delivery groups.");
            }
            setGroups(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <section>
            <button onClick={loadGroups} disabled={loading}>
                {loading ? "Loading..." : "My Delivery Groups"}
            </button>
            {error && <p role="alert">{error}</p>}
            {groups?.length === 0 && <p>You have no active delivery groups.</p>}
            {groups && groups.length > 0 && (
                <ul>
                    {groups.map(group => (
                        <li key={group.id}>
                            <button onClick={() => setSelectedGroup(group)}>
                                {group.restaurant} · {group.location} · {new Date(group.delivery_time).toLocaleString()}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {selectedGroup && (
                <div>
                    <h2>{selectedGroup.restaurant}</h2>
                    <p>Drop-off location: {selectedGroup.location}</p>
                    <p>Date: {new Date(selectedGroup.delivery_time).toLocaleDateString()}</p>
                    <p>Time: {new Date(selectedGroup.delivery_time).toLocaleTimeString(
                        [], { hour: "numeric", minute: "2-digit" }
                    )}</p>
                    <p>Members: {selectedGroup.member_count}/6</p>
                </div>
            )}
        </section>
    );
}
