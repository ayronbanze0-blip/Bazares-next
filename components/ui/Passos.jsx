import Icone from '@/components/Icone';

// Indicador de etapas (porta de Bazares.Stepper, core.js). passos: ['Dados', 'Fotos', 'Publicar'], atual: índice (0..n-1).
export function Passos({ passos = [], atual = 0, rotulo = 'Etapas' }) {
  return (
    <ol className="bz-stepper" aria-label={rotulo} style={{ listStyle: 'none', padding: 0 }}>
      {passos.map((l, i) => {
        const estado = i < atual ? 'done' : i === atual ? 'active' : 'pending';
        return (
          <li key={l} style={{ display: 'contents' }} aria-current={estado === 'active' ? 'step' : undefined}>
            <div className={`bz-step bz-step--${estado}`}>
              <div className="bz-step-dot">{i < atual ? <Icone n="check" s={14} w={3} /> : i + 1}</div>
              <div className="bz-step-label">{l}</div>
            </div>
            {i < passos.length - 1 ? <div className={`bz-step-line${i < atual ? ' bz-step-line--done' : ''}`} /> : null}
          </li>
        );
      })}
    </ol>
  );
}

// Barra de progresso com percentagem real (porta de Bazares.Progress). estado: undefined | 'done' | 'err'.
export function Progresso({ pct = 0, rotulo = '', estado }) {
  const v = Math.max(0, Math.min(100, estado === 'done' ? 100 : pct));
  return (
    <div>
      <div className="bz-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v)} aria-label={rotulo || 'Progresso'}>
        <div className={`bz-progress-bar${estado === 'done' ? ' bz-progress-bar--done' : estado === 'err' ? ' bz-progress-bar--err' : ''}`} style={{ width: `${v}%` }} />
      </div>
      {rotulo ? <div className="bz-progress-label">{rotulo}</div> : null}
    </div>
  );
}
