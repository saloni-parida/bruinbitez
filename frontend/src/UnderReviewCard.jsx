export default function UnderReviewCard({ name, onLogout }) {
    return (
        <div className="page">
            <div className="card status-card review">
                <h2>Account under review</h2>
                <p>
                    {name ? `${name}, your` : "Your"} account has been reported by multiple
                    users and is under inspection.
                </p>
                <p className="status-note">
                    You'll regain access if the reports are cleared. Please check back later for any updates.
                </p>
                <button onClick={onLogout}>Logout</button>
            </div>
        </div>
    );
}