import { useState } from "react";

export default function MyDeliveryGroups({ token, openChat }) {
    const [groups, setGroups] = useState(null);
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [loading, setLoading] = useState(false);
    const [leaving, setLeaving] = useState(false);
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

    async function leaveGroup(deliveryId) {
        setLeaving(true);
        setError("");
        try {
            const response = await fetch(`/api/groups/${deliveryId}/membership`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!response.ok) {
                const data = await response.json().catch(() => null);
                throw new Error(data?.error || `Could not leave group (HTTP ${response.status}).`);
            }
            setGroups(currentGroups => currentGroups.filter(group => group.id !== deliveryId));
            setSelectedGroup(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLeaving(false);
        }
    }

    return (

        <section>
            <div>
                {groups && (
                <div className="card joined-card">
                    <p>Groups Joined: {groups.length}</p>
                </div>
                )}
            </div>
            <button onClick={loadGroups} disabled={loading || leaving}>
                {loading ? "Loading..." : "My Delivery Groups"}
            </button>
            {error && <p role="alert" className="error">{error}</p>}
            {groups?.length === 0 && <p>You have no active delivery groups.</p>}
            {groups && groups.length > 0 && (
                <ul className="group-list">
                    {groups.map(group => (
                        <li key={group.id}>
                            <button onClick={() => setSelectedGroup(group)} disabled={leaving}>
                                {group.restaurant} · {group.location} · {new Date(group.delivery_time).toLocaleString()}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {selectedGroup && (
                <div className="group-card">
                    <h2>{selectedGroup.restaurant}</h2>
                    <p>Drop-off location: {selectedGroup.location}</p>
                    <p>Date: {new Date(selectedGroup.delivery_time).toLocaleDateString()}</p>
                    <p>Time: {new Date(selectedGroup.delivery_time).toLocaleTimeString(
                        [], { hour: "numeric", minute: "2-digit" }
                    )}</p>
                    <p>Members: {selectedGroup.member_count}/6</p>

                    <button onClick={() => openChat(selectedGroup)}>Chat</button>
                   
                    <button onClick={() => leaveGroup(selectedGroup.id)} disabled={leaving}>
                        {leaving ? "Leaving..." : "Leave Group"}
                    </button>
                </div>
            )}
        </section>
    );
}
