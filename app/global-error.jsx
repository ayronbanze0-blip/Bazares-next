'use client';
// Último recurso: falha no próprio layout. Tem de trazer <html> e <body>.
export default function GlobalError({ error, reset }) {
  return (
    <html lang="pt"><body style={{ fontFamily: 'system-ui, sans-serif', textAlign: 'center', padding: '64px 16px' }}>
      <h1>Algo correu mal</h1><p>Não foi possível carregar a Sokofy. Tente de novo.</p><p style={{ fontSize: 12, overflowWrap: 'anywhere' }}>{String(error?.message || '').slice(0, 200)}</p>
      <button onClick={() => reset()} style={{ padding: '10px 18px', borderRadius: 12, border: 0, background: '#00A3F5', color: '#fff', fontWeight: 700 }}>Tentar de novo</button>
    </body></html>
  );
}
