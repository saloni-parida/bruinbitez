import { useState, useEffect } from "react";

export default function AdminDashboard({ token, onLogout }) {
    const [reports, setReports] = useState([]);
    const [busyId, setBusyId] = useState(null);
    const [error, setError] = useState("");
    const [view, setView] = useState("reports"); 
    const [groups, setGroups] = useState([]);

    // Shared fetch helper: adds the token, handles expired logins and errors
    async function api(path, method = "GET") {
        const response = await fetch(`/api/admin${path}`, {
            method,
            headers: { Authorization: `Bearer ${token}` },
        });
        if (response.status === 401) {
            onLogout();
            throw new Error("Logged out");
        }
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Request failed");
        return data;
    }

    //LOADING REPORTS 
    async function loadReports() {
        try {
            setReports(await api("/reports?status=pending"));
            setError("");
        } catch (err) {
            setError(err.message);
        }
    }

    // Load now, then check for new reports every 15 seconds
    useEffect(() => {
        loadReports();
        const interval = setInterval(loadReports, 15000);
        return () => clearInterval(interval);
    }, []);

    async function decide(report, action) {        // action: approve or decline 
        if (action === "approve" &&
            !window.confirm(`Block ${report.reported_name}? They will lose access to their account.`)) {
            return;
        }
        setBusyId(report.id);
        setError("");
        try {
            await api(`/reports/${report.id}/${action}`, "POST");
            await loadReports();
        } catch (err) {
            setError(err.message);
        } finally {
            setBusyId(null);
        }
    }

    // LOADING GROUPS 
    async function loadGroups() {
        try {
            setGroups(await api("/groups"));
            setError("");
        } catch (err) {
            setError(err.message);
        }
    }

    useEffect(() => {
        if (view === "groups") loadGroups();
    }, [view]);

    return (
        <div className="page">
            <div className="header">
                <h1>BruinBitez Admin</h1>
                <button onClick={onLogout}>Logout</button>
            </div>

            {error && <p role="alert" className="error">{error}</p>}

            <div className="admin-tabs">
                <button className={view === "reports" ? "active" : ""} onClick={() => setView("reports")} style={{ marginRight: "10px", marginBottom: "10px"}}>
                    Reports
                </button>

                <button className={view === "groups" ? "active" : ""} onClick={() => setView("groups")}>
                    All Groups
                </button>
            </div>

            {view === "reports" && (
                <>
                    <h2>Reports to review ({reports.length})</h2>
                    {reports.length === 0 && <p>No reports to review.</p>}

                    {reports.map(r => (
                        <div key={r.id} className="card admin-report">
                            <div className="admin-report-top">
                                <strong>{r.reporter_name}</strong> reported <strong>{r.reported_name}</strong>
                                <span className={`status-badge ${r.reported_status}`}>
                                    {r.reported_status === "under_review" ? "Under review" : "Active"}
                                    {" · "}{r.pending_reporters} reporter{r.pending_reporters === 1 ? "" : "s"}
                                </span>
                            </div>

                            <p className="admin-meta">{r.restaurant} group · {r.reported_email}</p>

                            {r.message_content
                                ? <blockquote className="reported-message">"{r.message_content}"</blockquote>
                                : <p className="admin-empty">No message selected</p>}

                            <p><strong>Notes:</strong> {r.notes || <span className="admin-empty">None</span>}</p>

                            <div className="admin-actions">
                                <button
                                    className="modal-secondary"
                                    onClick={() => decide(r, "decline")}
                                    disabled={busyId !== null}
                                >
                                    {busyId === r.id ? "Working..." : "Decline"}
                                </button>
                                <button
                                    className="modal-danger"
                                    onClick={() => decide(r, "approve")}
                                    disabled={busyId !== null}
                                >
                                    {busyId === r.id ? "Working..." : "Approve & block"}
                                </button>
                            </div>
                        </div>
                    ))}
                </>
            )}
            {view === "groups" && (
                <>
                    <h2>All delivery groups ({groups.length})</h2>
                    {groups.length === 0 && <p>No groups yet.</p>}

                    {groups.map(g => {
                        const isPast = new Date(g.delivery_time) < new Date();
                        return (
                            <div key={g.id} className={isPast ? "card admin-group past" : "card admin-group"}>
                                <div>
                                    <strong>{g.restaurant}</strong> · {g.location}
                                    {g.completed_at && <span className="status-badge">Completed</span>}
                                    {!g.completed_at && isPast && <span className="status-badge">Past</span>}
                                </div>
                                <p className="admin-meta">
                                    {new Date(g.delivery_time).toLocaleString([], {
                                        month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
                                    })} · {g.member_count}/6 members
                                </p>
                                <p className="admin-meta">
                                    Created by {g.creator_name} ({g.creator_email})
                                </p>
                                <p className="admin-meta">
                                    Members: {g.member_names || "None"}
                                </p>
                            </div>
                        );
                    })}
                </>
            )}
        </div>
    );
}