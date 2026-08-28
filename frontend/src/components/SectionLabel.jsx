export default function SectionLabel({ icon, label, sublabel }) {
  return (
    <div className="section-label">
      <h2>{icon} {label}</h2>
      {sublabel && <span className="sublabel">— {sublabel}</span>}
    </div>
  )
}
