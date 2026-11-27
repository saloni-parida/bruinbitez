import { useCallback, useEffect, useState } from "react";

export default function MyDeliveryGroups({ token, openChat, onOrderCompleted }) {
    const [groups, setGroups] = useState(null);
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [loading, setLoading] = useState(false);
    const [leaving, setLeaving] = useState(false);
    const [completing, setCompleting] = useState(false);
    const [confirmations, setConfirmations] = useState({});
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    const loadGroups = useCallback(async () => {
        setLoading(true);
        setNotice("");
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
    }, [token]);

    useEffect(() => {
        loadGroups();
    }, [loadGroups]);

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
            setConfirmations(current => ({ ...current, [deliveryId]: null }));
        } catch (err) {
            setError(err.message);
        } finally {
            setLeaving(false);
        }
    }

    async function completeOrder(deliveryId) {
        setCompleting(true);
        setNotice("");
        setError("");
        try {
            const response = await fetch(`/api/groups/${deliveryId}/complete`, {
                method: "POST",
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await response.json().catch(() => null);
            if (!response.ok || typeof data?.completed !== "boolean") {
                throw new Error(data?.error || "Could not confirm order completion.");
            }

            if (data.completed) {
                setGroups(current => current.filter(group => group.id !== deliveryId));
                setSelectedGroup(null);
                setNotice("Order complete. Group chat is closed.");
                onOrderCompleted(deliveryId);
            } else {
                setConfirmations(current => ({ ...current, [deliveryId]: true }));
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setCompleting(false);
        }
    }

    const confirmation = confirmations[selectedGroup?.id];

    return (

        <section>
            <div>
                {groups && (
                <div className="card joined-card">
                    <p>Groups Joined: {groups.length}</p>
                </div>
                )}
            </div>
            {loading && <p role="status">Loading your groups...</p>}
            {notice && <p role="status">{notice}</p>}
            {error && <p role="alert" className="error">{error}</p>}
            {groups?.length === 0 && <p>You have no active delivery groups.</p>}
            {groups && groups.length > 0 && (
                <ul className="group-list">
                    {groups.map(group => (
                        <li key={group.id}>
                            <button onClick={() => setSelectedGroup(group)} disabled={leaving || completing}>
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

                    <button onClick={() => openChat(selectedGroup)} disabled={completing}>Chat</button>
                    <button onClick={() => leaveGroup(selectedGroup.id)} disabled={leaving || completing}>
                        {leaving ? "Leaving..." : "Leave Group"}
                    </button>
                    <button onClick={() => completeOrder(selectedGroup.id)} disabled={loading || leaving || completing || Boolean(confirmation)}>
                        {completing ? "Confirming..." : "Mark Order Complete"}
                    </button>
                    {confirmation && <p role="status">Completion confirmed. Waiting for other members.</p>}
                </div>
            )}
        </section>
    );
}
