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
    const [feeGroupId, setFeeGroupId] = useState(null);
    const [feeInput, setFeeInput] = useState("");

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
                headers: { 
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ deliveryFee: feeInput }),
            });
            const data = await response.json().catch(() => null);
            if (!response.ok || typeof data?.completed !== "boolean") {
                throw new Error(data?.error || "Could not confirm order completion.");
            }

            setFeeGroupId(null);
            setFeeInput("");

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
                        <button onClick={() => {
                            if (group.is_creator) {
                                setFeeGroupId(group.id);
                                setFeeInput("");
                            } else {
                                completeOrder(group.id);
                            }
                        }} disabled={busy || Boolean(confirmations[group.id]) || feeGroupId === group.id}>
                            {completingId === group.id ? "Confirming..." : "Mark Order Complete"}
                        </button>
                        <button onClick={() => leaveGroup(group.id)} disabled={busy}>
                            {leavingId === group.id ? "Leaving..." : "Leave Group"}
                        </button>
                    </div>
                    {feeGroupId === group.id && (
                        <form onSubmit={(e) => { e.preventDefault(); completeOrder(group.id); }}>
                            <label htmlFor={`fee-${group.id}`}>Delivery fee ($)</label>
                            <input
                                id={`fee-${group.id}`}
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="e.g. 5.99"
                                value={feeInput}
                                onChange={(e) => setFeeInput(e.target.value)}
                                required
                            />
                            <div className="group-actions">
                                <button type="submit" disabled={busy}>Confirm</button>
                                <button type="button" onClick={() => setFeeGroupId(null)} disabled={busy}>Cancel</button>
                            </div>
                        </form>
                    )}
                    {confirmations[group.id] && <p role="status">Completion confirmed. Waiting for other members.</p>}
                </article>
            ))}
        </section>
    );
}
