// Small statistic card used on the dashboards (label, big value, optional note and icon).
export default function StatCard({ label, value, note, icon = "◈" }) {
  return <div className="stat-card">
    <div className="d-flex justify-content-between">
      <span className="stat-label">{label}</span>
      <span className="stat-icon">{icon}</span>
    </div>
    <div className="stat-value">{value}</div>
    {note && <div className="stat-note">{note}</div>}
  </div>;
}
