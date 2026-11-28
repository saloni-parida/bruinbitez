import { useCallback, useEffect, useState } from "react";
import GroupDetails from "./GroupDetails";

export default function ViewGroups({ token, completedGroupIds, refreshKey }) {
    const [groups, setGroups] = useState([]);
    const [loaded, setLoaded] = useState(false);
    const [loading, setLoading] = useState(false);
    const [joiningId, setJoiningId] = useState(null);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");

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
    }, [getGroups, refreshKey]);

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
    const filteredGroups = availableGroups.filter(group => 
        group.restaurant.toLowerCase().includes(search.trim().toLowerCase())
    );

    return (
        <div>
            <input
                type="search"
                placeholder="Search by restaurant..."
                aria-label="Search by restaurant"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
            />
            {loading && <p role="status">Loading available groups...</p>}
            {error && <p role="alert" className="error">{error}</p>}
            {!loading && loaded && (
                <div>
                    {availableGroups.length === 0 && (
                        <p>No delivery groups are currently available.</p>
                    )}
                    {availableGroups.length > 0 && filteredGroups.length === 0 && (
                        <p>No matching restaurants found.</p>
                    )}

                    {filteredGroups.map((group) => (
                        <article key={group.id} className={group.is_full ? "group-card full" : "group-card"}>
                            <GroupDetails group={group} />
                            <div className="group-actions">
                                <button onClick={() => joinGroup(group.id)} disabled={group.is_full || group.is_member || joiningId !== null}>
                                    {group.is_member ? "Joined" : joiningId === group.id ? "Joining..." : "Join group"}
                                </button>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}
