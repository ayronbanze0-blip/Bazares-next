export default function Estatisticas({ itens }) {
  return <dl className="est" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 8, margin: '0 0 12px' }}>{itens.map(([k, v]) => <div key={k} style={{ background: 'var(--surf2)', borderRadius: 12, padding: '10px 12px' }}><dt className="u-caption">{k}</dt><dd style={{ margin: 0, fontWeight: 800, fontSize: 18 }}>{v}</dd></div>)}</dl>;
}
