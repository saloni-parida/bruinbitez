import { useCallback, useEffect, useState } from "react";
import GroupDetails from "./GroupDetails";

export default function ViewGroups({ token, completedGroupIds, refreshKey, onMembershipChanged }) {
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
            const response = await fetch(`/api/groups?q=${encodeURIComponent(search.trim())}`, {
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
    }, [token, search]);

    useEffect(() => {
        const timer = setTimeout(getGroups, 300);
        return () => clearTimeout(timer);
    }, [getGroups, refreshKey]);

// [GenAI Use] Prompt: "Role: React beginner. Context: Simple list of groups. Task: Show the most basic function that calls a join endpoint for a group id and then reloads the list. Criteria: Absolute minimum scaffolding, nothing else."
// [GenAI Use] LLM Response Start
// async function joinGroup(id) {
//   await fetch("/api/groups/" + id + "/join", { method: "POST" });
//   getGroups();
// }
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: This was only a starting skeleton. I added error handling, cleared and set the error state, checked response.ok, and made sure the list refresh waited for the join to finish before running. It was a very useful starting skeleton, though, since I was confused about how to use await before this. 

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
            onMembershipChanged();
        } catch (err) {
            setError(err.message);
        } finally {
            setJoiningId(null);
        }
    }

    const availableGroups = groups.filter(group => !completedGroupIds.includes(group.id));

    return (
        <div>
            <input
                type="search"
                placeholder="Search by restaurant or location..."
                aria-label="Search by restaurant or location"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
            />
            {loading && !loaded && <p role="status">Loading available groups...</p>}
            {error && <p role="alert" className="error">{error}</p>}
            {loaded && (
                <div>
                    {availableGroups.length === 0 && (
                        <p>{search.trim() ? "No matching groups found." : "No delivery groups are currently available."}</p>
                    )}

                    {availableGroups.map((group) => (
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
