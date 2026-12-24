import Link from 'next/link';
// Paginação por ligações (em vez do scroll infinito do vanilla): cada página tem URL própria e o Google segue-a.
export default function Pager({ base, params, page, pages }) {
  if (!pages || pages < 2) return null;
  const href = (n) => { const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v)); if (n > 1) q.set('pagina', n); const s = q.toString(); return s ? `${base}?${s}` : base; };
  return (
    <nav className="nx-pager" aria-label="Páginas">
      {page > 1 ? <Link className="btn btn-outline" href={href(page - 1)} rel="prev">‹ Anterior</Link> : <span />}
      <span>Página {page} de {pages}</span>
      {page < pages ? <Link className="btn btn-outline" href={href(page + 1)} rel="next">Seguinte ›</Link> : <span />}
    </nav>
  );
}
