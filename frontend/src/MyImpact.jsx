import { useEffect, useState } from "react";

export default function MyImpact({ token, refreshKey }) {
    const [summary, setSummary] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        async function loadSummary() {
            setError("");
            try {
                const response = await fetch("/api/me/summary", {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const data = await response.json();
                if (!response.ok) {
                    throw new Error(data.error || "Could not load your savings.");
                }
                setSummary(data);
            } catch (err) {
                setError(err.message);
            }
        }
        loadSummary();
    }, [token, refreshKey]);

    return (
        <section>
            <h2>My Impact</h2>
            {error && <p role="alert" className="error">{error}</p>}
            {summary && (
                <>
                    <p>Shared orders: <strong>{summary.sharedOrders}</strong></p>
                    <p>Estimated savings: <strong>${summary.estimatedSavings.toFixed(2)}</strong></p>
                     <p><small>Estimate based on the delivery fees you entered, split between group members.</small></p>
                </>
            )}
        </section>
    );
}