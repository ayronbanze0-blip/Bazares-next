'use client';
// CV anexado (privado) ou link antigo.
import { useState } from 'react';
import { request } from '@/lib/api';

export default function VerCv({ c, classe }) {
  const [erro, setErro] = useState('');
  if (c.cvUrl !== 'anexo') return <a className={classe} href={c.cvUrl} target="_blank" rel="noopener noreferrer">Ver CV</a>;
  const abrir = async () => {
    setErro('');
    try {
      const r = await request('GET', `/jobs/applications/${c.id}/cv`);
      const bytes = Uint8Array.from(atob(r.data.data), (x) => x.charCodeAt(0));
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })); a.download = 'cv.pdf'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } catch (x) { setErro(x?.message || 'Não foi possível abrir o CV.'); }
  };
  return <><button type="button" className={classe || 'btn btn-ghost btn-sm'} onClick={abrir}>Descarregar CV</button>{erro && <span role="alert">{erro}</span>}</>;
}
