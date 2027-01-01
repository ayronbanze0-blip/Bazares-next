'use client';
import { useEffect, useMemo } from 'react';
import Icone from '@/components/Icone';
import PublicarComo from '@/components/business/PublicarComo';
import TextoComMencoes from '@/components/forms/TextoComMencoes';

// Conteúdo da folha «Criar post» de um grupo: texto, até 4 fotos com pré-visualização e publicar.
export default function PublicarNoGrupo({ txt, setTxt, fotos, setFotos, busy, erro, publicar, aprovacao, como, setComo }) {
  const previas = useMemo(() => fotos.map((f) => URL.createObjectURL(f)), [fotos]);
  useEffect(() => () => previas.forEach((u) => URL.revokeObjectURL(u)), [previas]);
  return (
    <form onSubmit={publicar} style={{ display: 'grid', gap: 12 }}>
      <PublicarComo valor={como} mudar={setComo} />
      <TextoComMencoes value={txt} onChange={setTxt} rows={5} maxLength={2000} placeholder="O que quer partilhar com o grupo?" aria-label="Novo post" />
      {previas.length > 0 && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 6 }}>
        {previas.map((u, i) => <button key={u} type="button" aria-label={`Remover foto ${i + 1}`} onClick={() => setFotos(fotos.filter((_, n) => n !== i))} style={{ position: 'relative', padding: 0, border: 0, background: 'none' }}>
          <img src={u} alt="" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 10 }} />
          <span aria-hidden="true" style={{ position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: '50%', background: 'rgba(0,0,0,.65)', color: '#fff' }}>×</span>
        </button>)}
      </div>}
      {fotos.length < 4 && <label className="btn btn-ghost btn-block"><Icone n="image" s={18} w={2} /> Juntar fotos
        <input type="file" accept="image/*" multiple hidden onChange={(e) => { setFotos([...fotos, ...e.target.files].slice(0, 4)); e.target.value = ''; }} />
      </label>}
      {aprovacao && <p className="u-caption">Um administrador analisa o post antes de aparecer no grupo.</p>}
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      <button type="submit" className="btn btn-primary btn-block" disabled={busy || (!txt.trim() && !fotos.length)}>{busy ? 'A publicar…' : 'Publicar'}</button>
    </form>
  );
}
