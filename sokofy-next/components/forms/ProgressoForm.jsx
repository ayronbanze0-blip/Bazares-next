// Barra fina de progresso dos campos obrigatórios (equivalente do form-kit do vanilla; só lê o estado, não altera a submissão).
// passos: [[rótulo, preenchido]] — mostra quantos faltam, em texto, para quem usa leitor de ecrã.
export default function ProgressoForm({ passos }) {
  const feitos = passos.filter(([, ok]) => ok).length, total = passos.length, pc = total ? Math.round((feitos / total) * 100) : 0;
  const falta = passos.filter(([, ok]) => !ok).map(([l]) => l);
  return (
    <div style={{ margin: '4px 0 12px' }}>
      <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pc} aria-label="Campos obrigatórios preenchidos" style={{ height: 4, borderRadius: 2, background: 'var(--surf3, rgba(0,0,0,.08))', overflow: 'hidden' }}>
        <div style={{ width: `${pc}%`, height: '100%', background: 'var(--b-500)', transition: 'width .2s' }} />
      </div>
      <p className="u-caption" style={{ margin: '4px 0 0' }}>{falta.length ? `Falta: ${falta.join(', ')}` : 'Tudo preenchido: pronto a publicar.'}</p>
    </div>
  );
}
