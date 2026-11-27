export default function BlockedCard({ name, onLogout }) {
    return (
        <div className="page">
            <div className="card status-card blocked">
                <h2>Account blocked</h2>
                <p>
                    {name ? `${name}, your` : "Your"} account access has been blocked
                    for inappropriate behavior in a group chat.
                </p>
                <p className="status-note">
                    If you think this is a mistake, please contact the BruinBitez team.
                </p>
                <button onClick={onLogout}>Logout</button>
            </div>
        </div>
    );
}