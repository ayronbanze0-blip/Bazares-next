'use client';
import { useState } from 'react';
// Partilha do telemóvel; sem ela, copia a ligação.
export default function Partilhar({ titulo, caminho }) {
  const [aviso, setAviso] = useState('');
  const partilhar = async () => {
    const url = new URL(caminho, window.location.origin).href;
    try {
      if (navigator.share) await navigator.share({ title: titulo, url });
      else { await navigator.clipboard.writeText(url); setAviso('Ligação copiada'); }
    } catch (e) { if (e?.name !== 'AbortError') setAviso('Não foi possível partilhar'); }
  };
  return <button type="button" className="btn btn-ghost btn-sm" onClick={partilhar}>{aviso || 'Partilhar'}</button>;
}
