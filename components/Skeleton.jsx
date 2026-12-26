// Esqueletos de carregamento (sem hooks: servem em páginas de servidor e em loading.jsx). Animação em tokens.css (.nx-sk).
export const Sk = ({ w = '100%', h = 14, r = 8, style }) => <span className="nx-sk" aria-hidden="true" style={{ display: 'block', width: w, height: h, borderRadius: r, ...style }} />;

export function SkGrelha({ n = 8 }) {
  return (
    <div className="p-grid" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="p-card" style={{ pointerEvents: 'none' }}>
          <Sk h={0} r={12} style={{ paddingTop: '100%' }} />
          <div style={{ padding: 10, display: 'grid', gap: 8 }}><Sk w="80%" /><Sk w="40%" h={12} /></div>
        </div>
      ))}
    </div>
  );
}

export function SkLista({ n = 6 }) {
  return (
    <div style={{ display: 'grid', gap: 10 }} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'center' }}><Sk w={42} h={42} r={21} style={{ flex: 'none' }} /><div style={{ flex: 1, display: 'grid', gap: 6 }}><Sk w="55%" /><Sk w="35%" h={12} /></div></div>
      ))}
    </div>
  );
}

// Moldura padrão de loading.jsx: anuncia "a carregar" aos leitores de ecrã uma só vez.
export function SkPagina({ tipo = 'grelha' }) {
  return <div className="pg-body hm" aria-busy="true" role="status"><span className="u-sr" style={{ position: 'absolute', left: -9999 }}>A carregar…</span><Sk w="45%" h={22} style={{ margin: '8px 0 16px' }} />{tipo === 'lista' ? <SkLista /> : <SkGrelha />}</div>;
}
