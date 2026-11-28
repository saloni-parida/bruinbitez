export default function GroupDetails({ group }) {
    return (
        <>
            <h3>{group.restaurant}</h3>
            {group.is_full && <p className="full-badge">Full</p>}
            <p>
                {group.location} · {new Date(group.delivery_time).toLocaleString([], {
                    year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
                })} · {group.member_count}/6 members
            </p>
        </>
    );
}
