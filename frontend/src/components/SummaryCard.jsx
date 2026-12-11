import Icon from './Icon.jsx';

function SummaryCard({ label, value, note, icon, tint, progress, trend = false, onClick }) {
  function handleKeyDown(event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onClick();
    }
  }

  return (
    <article
      className="metric-card"
      role="button"
      onClick={onClick}
      onKeyDown={handleKeyDown}
      aria-label={`${label}: ${value}. ${note}`}
      tabIndex={0}
    >
      <div className="metric-top">
        <span className="metric-label">{label}</span>
        <span className={`metric-icon tint-${tint}`}><Icon name={icon} /></span>
      </div>
      <div className="metric-value">{value}</div>
      <div className="metric-foot">{note}</div>
      {progress !== undefined && (
        <div
          className="metric-progress"
          role="progressbar"
          aria-label="Completed tasks"
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow={progress}
        >
          <span style={{ width: `${progress}%` }} />
        </div>
      )}
      {trend && (
        <div className="metric-sparkline" aria-hidden="true">
          <span /><span /><span /><span /><span /><span /><span />
        </div>
      )}
    </article>
  );
}

export default SummaryCard;
