'use client';
import { useEffect, useRef, useState } from 'react';
import { criarMapaPin, posicaoActual, erroGeo } from '@/lib/mapa';

// Morada com pin (opcional). Se o mapa não carregar, a morada em texto e a localização continuam a funcionar.
export default function MapaEntrega({ ponto, definir, erro }) {
  const caixa = useRef(null), mapa = useRef(null), alvo = useRef(ponto);
  const [falhou, setFalhou] = useState(false), [aLer, setALer] = useState(false);
  alvo.current = ponto;
  useEffect(() => {
    let vivo = true;
    criarMapaPin(caixa.current, { ...(alvo.current || {}), arrastavel: true })
      .then((m) => { if (!vivo) return m.remover(); mapa.current = m; m.aoSoltar(definir); if (alvo.current) m.mover(alvo.current.lat, alvo.current.lng); })
      .catch(() => vivo && setFalhou(true));
    return () => { vivo = false; mapa.current?.remover(); mapa.current = null; };
  }, [definir]);
  useEffect(() => { if (ponto) mapa.current?.mover(ponto.lat, ponto.lng); }, [ponto]);
  async function localizar() {
    setALer(true);
    try { definir(await posicaoActual()); } catch (e) { erro(erroGeo(e)); }
    setALer(false);
  }
  return (
    <div className="fg">
      <div style={{ display: 'flex', gap: 8, marginBottom: 4 }}><button type="button" className="btn btn-soft btn-sm" disabled={aLer} onClick={localizar}>{aLer ? 'A obter a sua localização…' : 'Usar a minha localização'}</button></div>
      {ponto && <p className="u-caption" role="status">Localização guardada.</p>}
      <div style={{ width: '100%', height: 200, borderRadius: 14, background: 'var(--n-100)', overflow: 'hidden' }}>
        {falhou ? <div style={{ padding: 12, fontSize: 12, color: 'var(--t4)', textAlign: 'center' }}>Mapa indisponível agora — a morada em texto e &quot;Usar a minha localização&quot; continuam a funcionar.</div> : <div ref={caixa} style={{ width: '100%', height: '100%' }} />}
      </div>
    </div>
  );
}
