import { useState } from "react";


//overlay to make report more clear
function Shell({ title, onClose, children }) {
    return (
        <div className="modal-overlay" onClick={onClose}>
            {/* clicking area makes the dialog dispaapper  */}
            <div className="modal" onClick={e => e.stopPropagation()}>
                <h3>{title}</h3>
                {children}
            </div>
        </div>
    );
}

export default function ReportModal({ messages, userId, groupId, token, onClose }) {
    const [step, setStep] = useState("pickUser");      // 'pickUser' | 'details' | 'confirm' | 'done'
    const [selectedUser, setSelectedUser] = useState(null);       // { id, name }
    const [selectedMessageId, setSelectedMessageId] = useState(null);
    const [notes, setNotes] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState(null);         // { ok, text }

    // unique senders, excluding yourself
    const people = [];
    const seen = new Set();
    for (const m of messages) {
        const id = Number(m.user_id);
        if (id === Number(userId) || seen.has(id)) continue;
        seen.add(id);
        people.push({ id, name: m.sender_name });
    }

    const theirMessages = selectedUser
        ? messages.filter(m => Number(m.user_id) === selectedUser.id)
        : [];

    const canContinue = selectedMessageId !== null || notes.trim() !== "";


    async function submitReport() {
        setSubmitting(true);
        try {
            const response = await fetch(`/api/groups/${groupId}/reports`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    reportedUserId: selectedUser.id,
                    messageId: selectedMessageId,
                    notes: notes.trim(),
                }),
            });
            const data = await response.json();
            if (response.ok) {
                setResult({ ok: true, text: "Report submitted. An admin will review it." });
            } else {
                setResult({ ok: false, text: data.error || "Could not submit the report." });
            }
        } catch {
            setResult({ ok: false, text: "Can't reach the server." });
        } finally {
            setSubmitting(false);
            setStep("done");
        }
    }

    // screen 1 --> pick user to report
    if (step === "pickUser") {
        return (
            <Shell title="Who do you want to report?" onClose={onClose}>
                {people.length === 0 && <p>No one else has sent a message yet.</p>}
                {people.map(p => (
                    <button
                        key={p.id}
                        className="report-option"
                        onClick={() => {
                            setSelectedUser(p);
                            setSelectedMessageId(null);
                            setStep("details");
                        }}
                    >
                        {p.name}
                    </button>
                ))}
                <div className="modal-actions">
                    <button className="modal-secondary" onClick={onClose}>Cancel</button>
                </div>
            </Shell>
        );
    }

    // screen 2 --> write a message
    if (step === "details") {
        return (
            <Shell title={`Report ${selectedUser.name}`} onClose={onClose}>
                <p>Select the inappropriate message (optional):</p>
                <div className="report-message-list">
                    {theirMessages.map(m => (
                        <button
                            key={m.id}
                            className={m.id === selectedMessageId ? "report-option selected" : "report-option"}
                            onClick={() => setSelectedMessageId(m.id === selectedMessageId ? null : m.id)}
                        >
                            {m.content}
                        </button>
                    ))}
                </div>

                <label htmlFor="report-notes">Notes (optional):</label>
                <textarea
                    id="report-notes"
                    value={notes}
                    maxLength={1000}
                    onChange={e => setNotes(e.target.value)}
                    placeholder="Why was this inappropriate?"
                />

                <div className="modal-actions">
                    <button className="modal-secondary" onClick={() => setStep("pickUser")}>Back</button>
                    <button onClick={() => setStep("confirm")} disabled={!canContinue}>Next</button>
                </div>
            </Shell>
        );
    }

    // screen 3 --> are you sure
    if (step === "confirm") {
        return (
            <Shell title="Are you sure you want to report this user?" onClose={onClose}>
                <p>You're reporting <strong>{selectedUser.name}</strong>. An admin will review your report.</p>
                <div className="modal-actions">
                    <button className="modal-secondary" onClick={() => setStep("details")} disabled={submitting}>No</button>
                    <button className="modal-danger" onClick={submitReport} disabled={submitting}>
                        {submitting ? "Submitting..." : "Yes, report"}
                    </button>
                </div>
            </Shell>
        );
    }

    // screen 4 --> confirmation screen
    return (
        <Shell title={result?.ok ? "Report submitted" : "Couldn't submit report"} onClose={onClose}>
            <p>{result?.text}</p>
            <div className="modal-actions">
                <button onClick={onClose}>Close</button>
            </div>
        </Shell>
    );
}