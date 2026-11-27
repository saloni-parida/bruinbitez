import { useCallback, useEffect, useState } from "react";

export default function ViewGroups({ token, completedGroupIds }) {
    const [groups, setGroups] = useState([]);
    const [loaded, setLoaded] = useState(false);
    const [loading, setLoading] = useState(false);
    const [joiningId, setJoiningId] = useState(null);
    const [error, setError] = useState("");

    const getGroups = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const response = await fetch("/api/groups", {
                headers: { Authorization: `Bearer ${token}` },
            });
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
    }, [token]);

    useEffect(() => {
        getGroups();
    }, [getGroups]);

    async function joinGroup(deliveryId) {
        setJoiningId(deliveryId);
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
        } finally {
            setJoiningId(null);
        }
    }

    const availableGroups = groups.filter(group => !completedGroupIds.includes(group.id));

    return (
        <div>
            {loading && <p role="status">Loading available groups...</p>}
            {error && <p role="alert" className="error">{error}</p>}
            {!loading && loaded && (
                <div>
                    {availableGroups.length === 0 && (
                        <p>No delivery groups are currently available.</p>
                    )}
                    {availableGroups.map((group) => (
                        <div key={group.id} className={group.is_full ? "group-card full" : "group-card"}>
                            <h2>{group.restaurant}</h2>
                            {group.is_full && <p className="full-badge">Full</p>}
                            <p>Drop-off location: {group.location}</p>
                            <p>Date: {new Date(group.delivery_time).toLocaleDateString()}</p>
                            <p>Time: {new Date(group.delivery_time).toLocaleTimeString(
                                [], { hour: "numeric", minute: "2-digit" }
                            )}</p>
                            <p>Members: {group.member_count}/6</p>
                            
                            <button onClick={() => joinGroup(group.id)} disabled={group.is_full || group.is_member || joiningId !== null}>
                                {group.is_member ? "Joined" : joiningId === group.id ? "Joining..." : "Join group"}
                            </button>

                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
