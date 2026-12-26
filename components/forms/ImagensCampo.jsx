'use client';
import { useEffect, useRef, useState } from 'react';
import { validarImagem } from '@/lib/imagem';
import Icone from '@/components/Icone';
import EditorImagem from '@/components/criacao/EditorImagem';

// Escolher fotos com pré-visualização. `existentes`: fotos já gravadas (edição), com botão de remover.
// Cada foto nova tem o botão Editar (cortar, filtros, brilho…). As já gravadas só o têm com `editarExistentes`: a foto editada entra como nova e a
// antiga sai pelo `onRemoverExistente`, por isso só deve ligar quem aplica a remoção ao guardar (não a que apaga logo no servidor).
export default function ImagensCampo({ ficheiros, onChange, max = 10, existentes = [], onRemoverExistente, editarExistentes = false, onMover, onMelhorar, vanilla = false, grade = false }) {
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
  // Variante do novoproduto.html (classes .imgup-*): zona de largar com contador e grelha de miniaturas com capa, lápis e ×.
  if (vanilla) {
    const abrir = () => ref.current?.click();
    return (
      <div className="fg" style={{ marginBottom: 0 }}>
        {!total && <div className="imgup-drop" role="button" tabIndex={0} onClick={abrir} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), abrir())}>
          <div className="ico"><Icone n="camera" s={22} w={2} /></div>
          <div><strong>Toque para escolher fotos</strong> ou arraste aqui</div>
          <small>JPG, PNG ou WEBP · até {max} imagens · a primeira é a capa</small>
        </div>}
        <input ref={ref} type="file" accept="image/jpeg,image/jpg,image/png,image/webp" multiple onChange={add} hidden />
        <div className="imgup-count"><span>Imagens seleccionadas</span><b>{total}/{max}</b></div>
        {aviso && <p className="alert a-err" role="alert">{aviso}</p>}
        <div className="imgup-grid">
          {existentes.map((im, i) => (
            <div key={im.id} className="imgup-thumb">
              <img src={im.url} alt={i === 0 ? 'Foto de capa' : ''} loading="lazy" decoding="async" />
              {onRemoverExistente && <button type="button" className="imgup-rm" onClick={() => onRemoverExistente(im)} aria-label="Remover imagem"><Icone n="close" s={12} w={2.2} /></button>}
              {onMelhorar && <button type="button" className="imgup-edit" onClick={() => onMelhorar(im)} aria-label="Melhorar foto (Premium)" title="Melhorar foto (Premium)"><Icone n="star" s={12} w={2.2} /></button>}
              {onMover && existentes.length > 1 && <span style={{ position: 'absolute', left: 0, right: 0, bottom: 0, display: 'flex', justifyContent: 'center', gap: 2 }}><button type="button" className="btn btn-soft" style={{ padding: '0 8px', minHeight: 22 }} disabled={i === 0} onClick={() => onMover(i, -1)} aria-label="Mover foto para trás">‹</button><button type="button" className="btn btn-soft" style={{ padding: '0 8px', minHeight: 22 }} disabled={i === existentes.length - 1} onClick={() => onMover(i, 1)} aria-label="Mover foto para a frente">›</button></span>}
              {i === 0 && <div className="imgup-cover">Capa</div>}
            </div>
          ))}
          {urls.map((u, k) => (
            <div key={u} className="imgup-thumb">
              <img src={u} alt="" loading="lazy" decoding="async" />
              <button type="button" className="imgup-edit" onClick={() => setEditando({ k })} title="Editar foto" aria-label="Editar foto"><Icone n="edit" s={12} w={2.2} /></button>
              <button type="button" className="imgup-rm" onClick={() => onChange(ficheiros.filter((_, j) => j !== k))} aria-label="Remover imagem"><Icone n="close" s={12} w={2.2} /></button>
              {!existentes.length && k === 0 && <div className="imgup-cover">Capa</div>}
            </div>
          ))}
          {total > 0 && total < max && <button type="button" className="imgup-add" onClick={abrir} aria-label="Adicionar mais fotos"><Icone n="plus" s={20} w={2} /></button>}
        </div>
        {editando && <EditorImagem fonte={editando.im ? editando.im.url : ficheiros[editando.k]} onConcluir={editada} onCancelar={() => setEditando(null)} />}
      </div>
    );
  }
  if (grade) { // grelha do vanilla (anuncio.html): .ann-media-grid com capa, lápis, remover, "Adicionar" e espaços vazios
    const celulas = [], slots = Math.min(max, Math.max(6, total + 1));
    const xis = <svg className="ico-inline" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>;
    const lapisG = (aoClicar) => <button type="button" className="imgup-edit" style={{ top: 1, left: 1, bottom: 'auto', right: 'auto', width: 17, height: 17 }} onClick={aoClicar} title="Editar foto" aria-label="Editar foto"><Icone n="pencil" s={10} w={2.2} /></button>;
    const fotos = [...existentes.map((im) => ({ k: `e${im.id}`, src: im.url, edita: editarExistentes ? () => setEditando({ im }) : null, tira: () => onRemoverExistente?.(im) })), ...urls.map((u, k) => ({ k: u, src: u, edita: () => setEditando({ k }), tira: () => onChange(ficheiros.filter((_, j) => j !== k)) }))];
    for (let i = 0; i < slots; i++) {
      const f = fotos[i];
      if (f) celulas.push(<div key={f.k} className="ann-mg-cell"><img loading="lazy" decoding="async" src={f.src} alt={i === 0 ? 'Foto de capa' : ''} />{i === 0 && <div className="ann-thumb-cover">CAPA</div>}{f.edita && lapisG(f.edita)}<button type="button" className="ann-thumb-rm" onClick={f.tira} aria-label="Remover foto">{xis}</button></div>);
      else if (i === fotos.length) celulas.push(<div key="add" className="ann-mg-cell ann-mg-add" role="button" tabIndex={0} onClick={() => ref.current?.click()} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), ref.current?.click())}><Icone n="plus" s={18} w={2.4} /><span>Adicionar</span></div>);
      else celulas.push(<div key={`g${i}`} className="ann-mg-cell ann-mg-ghost"><Icone n="image" s={18} w={1.6} /></div>);
    }
    return (
      <div className="fg">
        <label>Fotos (opcional) — até {max}</label>
        {aviso && <p className="alert a-err" role="alert">{aviso}</p>}
        <div className="ann-media-grid">{celulas}</div>
        <input ref={ref} type="file" accept="image/jpeg,image/jpg,image/png,image/webp" multiple onChange={add} hidden />
        <div className="ann-format-hint"><Icone n="image" s={15} w={2} /> Formato recomendado: 1:1 (quadrado) ou 4:5 (vertical)</div>
        {editando && <EditorImagem fonte={editando.im ? editando.im.url : ficheiros[editando.k]} onConcluir={editada} onCancelar={() => setEditando(null)} />}
      </div>
    );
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
