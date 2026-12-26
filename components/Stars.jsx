export default function Stars({ value = 0, max = 5 }) {
  return (
    <span className="stars" aria-label={`${Number(value || 0).toFixed(1)} de ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} style={{ color: i + 1 <= Math.round(value || 0) ? '#F59E0B' : 'var(--brd2)' }}>
          <svg className="ico-inline" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
        </span>
      ))}
    </span>
  );
}
