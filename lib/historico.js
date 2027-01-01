'use client';
import { useCallback, useRef, useState } from 'react';

// Anular/refazer para formulários. `base` carrega dados do servidor sem os pôr no histórico.
export function useHistorico(inicial) {
  const [h, setH] = useState(() => ({ v: typeof inicial === 'function' ? inicial() : inicial, atras: [], frente: [] }));
  const ultimo = useRef({ chave: '', t: 0 });
  const set = useCallback((x) => {
    const t = Date.now();
    setH((o) => {
      const v = typeof x === 'function' ? x(o.v) : x;
      const chave = Object.keys({ ...o.v, ...v }).filter((k) => o.v[k] !== v[k]).join();
      if (!chave) return o;
      // Teclas seguidas no mesmo campo contam como um só passo.
      const junta = chave === ultimo.current.chave && t - ultimo.current.t < 800;
      ultimo.current = { chave, t };
      return { v, atras: junta ? o.atras : [...o.atras.slice(-49), o.v], frente: [] };
    });
  }, []);
  const base = useCallback((x) => setH((o) => ({ v: typeof x === 'function' ? x(o.v) : x, atras: [], frente: [] })), []);
  const mover = (recuar) => {
    ultimo.current = { chave: '', t: 0 };
    setH((o) => {
      const de = recuar ? o.atras : o.frente;
      if (!de.length) return o;
      const v = de[de.length - 1], resto = de.slice(0, -1);
      return recuar ? { v, atras: resto, frente: [...o.frente, o.v] } : { v, atras: [...o.atras, o.v], frente: resto };
    });
  };
  const barra = (h.atras.length > 0 || h.frente.length > 0) && (
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginBottom: 8 }}>
      <button type="button" className="btn btn-soft btn-sm" disabled={!h.atras.length} onClick={() => mover(true)}>Anular</button>
      <button type="button" className="btn btn-soft btn-sm" disabled={!h.frente.length} onClick={() => mover(false)}>Refazer</button>
    </div>
  );
  return [h.v, set, barra, base];
}
