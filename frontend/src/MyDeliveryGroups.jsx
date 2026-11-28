import { useCallback, useEffect, useState } from "react";
import GroupDetails from "./GroupDetails";

export default function MyDeliveryGroups({ token, openChat, onOrderCompleted, refreshKey, onMembershipChanged }) {
    const [groups, setGroups] = useState(null);
    const [loading, setLoading] = useState(false);
    const [leavingId, setLeavingId] = useState(null);
    const [completingId, setCompletingId] = useState(null);
    const [confirmations, setConfirmations] = useState({});
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    const loadGroups = useCallback(async () => {
        setLoading(true);
        setNotice("");
        setError("");
        setGroups(null);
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
    }, [loadGroups, refreshKey]);

    async function leaveGroup(deliveryId) {
        setLeavingId(deliveryId);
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
            setConfirmations(current => ({ ...current, [deliveryId]: null }));
            onMembershipChanged();
        } catch (err) {
            setError(err.message);
        } finally {
            setLeavingId(null);
        }
    }

    async function completeOrder(deliveryId) {
        setCompletingId(deliveryId);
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
                setNotice("Order complete. Group chat is closed.");
                onOrderCompleted(deliveryId);
            } else {
                setConfirmations(current => ({ ...current, [deliveryId]: true }));
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setCompletingId(null);
        }
    }

    const busy = leavingId !== null || completingId !== null;

    return (
        <section>
            <h2>My Groups{groups && ` (${groups.length})`}</h2>
            {loading && <p role="status">Loading your groups...</p>}
            {notice && <p role="status">{notice}</p>}
            {error && <p role="alert" className="error">{error}</p>}
            {groups?.length === 0 && <p>You have no active delivery groups.</p>}
            {groups?.map(group => (
                <article key={group.id} className="group-card">
                    <GroupDetails group={group} />
                    <div className="group-actions">
                        <button onClick={() => openChat(group)} disabled={busy}>Chat</button>
                        <button onClick={() => completeOrder(group.id)} disabled={busy || Boolean(confirmations[group.id])}>
                            {completingId === group.id ? "Confirming..." : "Mark Order Complete"}
                        </button>
                        <button onClick={() => leaveGroup(group.id)} disabled={busy}>
                            {leavingId === group.id ? "Leaving..." : "Leave Group"}
                        </button>
                    </div>
                    {confirmations[group.id] && <p role="status">Completion confirmed. Waiting for other members.</p>}
                </article>
            ))}
        </section>
    );
}
