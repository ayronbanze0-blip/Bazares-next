'use client';
import { useEffect, useRef, useState } from 'react';
import { validarImagem } from '@/lib/imagem';
import Icone from '@/components/Icone';
import EditorImagem from '@/components/criacao/EditorImagem';

// Escolher fotos com pré-visualização. `existentes`: fotos já gravadas (edição), com botão de remover.
// Cada foto nova tem o botão Editar (cortar, filtros, brilho…). As já gravadas só o têm com `editarExistentes`: a foto editada entra como nova e a
// antiga sai pelo `onRemoverExistente`, por isso só deve ligar quem aplica a remoção ao guardar (não a que apaga logo no servidor).
export default function ImagensCampo({ ficheiros, onChange, max = 10, existentes = [], onRemoverExistente, editarExistentes = false, onMover, onMelhorar }) {
  const ref = useRef(null);
  const [urls, setUrls] = useState([]);
  useEffect(() => { const u = ficheiros.map((f) => URL.createObjectURL(f)); setUrls(u); return () => u.forEach(URL.revokeObjectURL); }, [ficheiros]);
  const total = existentes.length + ficheiros.length;
  const [aviso, setAviso] = useState('');
  const [editando, setEditando] = useState(null); // { k } foto nova · { im } foto já gravada
  async function add(e) {
    const escolhidos = [...e.target.files]; e.target.value = '';
    const erros = [], novos = [];
    for (const f of escolhidos) { const m = await validarImagem(f); m ? erros.push(m) : novos.push(f); }
    setAviso(erros.join(' '));
    onChange([...ficheiros, ...novos].slice(0, Math.max(0, max - existentes.length)));
  }
  const mini = { width: 72, height: 72, borderRadius: 10, objectFit: 'cover' };
  const lapis = { position: 'absolute', left: 4, bottom: 4, width: 26, height: 26, borderRadius: 13, border: 0, background: 'rgba(0,0,0,.65)', color: '#fff', display: 'grid', placeItems: 'center', padding: 0, cursor: 'pointer' };
  const btnEditar = (aoClicar) => <button type="button" onClick={aoClicar} aria-label="Editar foto" style={lapis}><Icone n="edit" s={14} w={2.2} /></button>;
  function editada(novo) {
    const e = editando; setEditando(null); if (!e) return;
    if (e.im) { onRemoverExistente?.(e.im); onChange([...ficheiros, novo]); } else onChange(ficheiros.map((f, j) => (j === e.k ? novo : f)));
  }
  return (
    <div className="fg">
      <label>Fotos ({total}/{max})</label>
      {aviso && <p className="alert a-err" role="alert">{aviso}</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingBottom: onMover && existentes.length > 1 ? 28 : 0 }}>
        {existentes.map((im, i) => <div key={im.id} style={{ position: 'relative' }}><img src={im.url} alt={i === 0 ? 'Foto de capa' : ''} style={mini} />{onMover && existentes.length > 1 && <span style={{ position: 'absolute', left: 0, right: 0, bottom: -26, display: 'flex', justifyContent: 'center', gap: 2 }}><button type="button" className="btn btn-outline" style={{ padding: '0 8px', minHeight: 24 }} disabled={i === 0} onClick={() => onMover(i, -1)} aria-label="Mover foto para trás">‹</button><button type="button" className="btn btn-outline" style={{ padding: '0 8px', minHeight: 24 }} disabled={i === existentes.length - 1} onClick={() => onMover(i, 1)} aria-label="Mover foto para a frente">›</button></span>}{onMelhorar && <button type="button" onClick={() => onMelhorar(im)} aria-label="Melhorar foto (Premium)" style={{ position: 'absolute', right: 4, bottom: 4, width: 26, height: 26, borderRadius: 13, border: 0, background: 'rgba(0,0,0,.65)', color: '#fff', display: 'grid', placeItems: 'center', padding: 0, cursor: 'pointer' }}><Icone n="sparkle" s={14} w={2.2} /></button>}{editarExistentes && btnEditar(() => setEditando({ im }))}<button type="button" onClick={() => onRemoverExistente?.(im)} aria-label="Remover foto" style={{ position: 'absolute', top: -6, right: -6, width: 24, height: 24, borderRadius: 12, border: 0, background: '#DC2626', color: '#fff' }}>✕</button></div>)}
        {urls.map((u, k) => <div key={u} style={{ position: 'relative' }}><img src={u} alt="" style={mini} />{btnEditar(() => setEditando({ k }))}<button type="button" onClick={() => onChange(ficheiros.filter((_, j) => j !== k))} aria-label="Remover foto" style={{ position: 'absolute', top: -6, right: -6, width: 24, height: 24, borderRadius: 12, border: 0, background: '#DC2626', color: '#fff' }}>✕</button></div>)}
        {total < max && <button type="button" className="btn btn-outline" onClick={() => ref.current?.click()} style={{ width: 72, height: 72 }}>+</button>}
      </div>
      <input ref={ref} type="file" accept="image/*" multiple onChange={add} hidden />
      {editando && <EditorImagem fonte={editando.im ? editando.im.url : ficheiros[editando.k]} onConcluir={editada} onCancelar={() => setEditando(null)} />}
    </div>
  );
}
