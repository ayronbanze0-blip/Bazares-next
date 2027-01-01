'use client';
import { useHistorico } from '@/lib/historico';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { cld } from '@/lib/format';
import { avisar } from '@/lib/avisos';
import { comprimir, validarImagem } from '@/lib/imagem';
import Camada from '@/components/ui/Camada';
import Icone from '@/components/Icone';

// Edição do próprio perfil, como em pessoa.html: menu da capa/foto (openPhotoMenu) e as folhas "Editar perfil",
// "Informações da conta" e "Endereço de levantamento". `pedido`: '' | editar | info | addr | capa | avatar.
const TIPOS = 'image/jpeg,image/jpg,image/png,image/webp';
const Info = ({ ico, rotulo, valor }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, background: 'var(--surf3)', borderRadius: 'var(--r)', border: '1px solid var(--brd)' }}>
    <span style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--b-50)', color: 'var(--b-600)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icone n={ico} s={16} /></span>
    <div><div style={{ fontSize: 11, color: 'var(--t3)', textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 700 }}>{rotulo}</div><div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)', overflowWrap: 'anywhere' }}>{valor || 'Não indicado'}</div></div>
  </div>
);

export default function EdicaoPerfil({ pedido, pedir, ver }) {
  const { user, recarregar } = useSession();
  const [f, setF, barraF, baseF] = useHistorico({ name: '', bio: '', phone: '', location: '' }); const [endereco, setEndereco] = useState(''), [busy, setBusy] = useState(false);
  const refFoto = useRef(null), tipo = useRef('avatar');
  // O Menu e as Definições chegam com ?edit=1|info|addr.
  const edit = useSearchParams().get('edit');
  useEffect(() => { if (!user || !edit) return undefined; const t = setTimeout(() => pedir(edit === 'info' || edit === 'addr' ? edit : 'editar'), 250); return () => clearTimeout(t); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [edit, !!user]);
  useEffect(() => {
    if (pedido === 'editar') baseF({ name: user?.name || '', bio: user?.bio || '', phone: user?.phone || '', location: user?.location || '' });
    if (pedido === 'addr') setEndereco(user?.location || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedido]);
  if (!user) return null;
  const fechar = () => pedir('');

  async function gravar(body, ok) {
    setBusy(true);
    try { await request('PUT', '/users/me', { body }); await recarregar(); fechar(); avisar(ok, 'ok'); }
    catch (e) { avisar(e?.message || 'Não foi possível guardar.', 'err'); }
    setBusy(false);
  }
  function guardar() {
    const b = { name: f.name.trim(), bio: f.bio.trim(), phone: f.phone.trim(), location: f.location.trim() };
    if (!b.name) return avisar('O nome é obrigatório.', 'warn');
    if (b.phone && b.phone.replace(/\D/g, '').length < 9) return avisar('Indique um telefone válido (9 dígitos, ex.: 84 123 4567).', 'warn');
    gravar(b, 'Perfil actualizado.');
  }
  function guardarEndereco() {
    const location = endereco.trim();
    if (!location) return avisar('Indique um endereço.', 'warn');
    gravar({ location }, 'Endereço actualizado.');
  }
  async function enviar(ev) {
    const file = ev.target.files?.[0]; ev.target.value = ''; if (!file) return;
    const capa = tipo.current === 'capa';
    const m = await validarImagem(file, 5); if (m) return avisar(m, 'warn');
    try {
      const blob = await comprimir(file, capa ? 2048 : 800), nome = blob.name || file.name || 'foto.jpg';
      if (!capa) { const fd = new FormData(); fd.append('avatar', blob, nome); await request('PUT', '/users/me', { body: fd, timeout: 60000, tries: 1 }); }
      else {
        let ultimo = null, feito = false;
        for (const campo of ['cover', 'image', 'file']) { try { const fd = new FormData(); fd.append(campo, blob, nome); await request('PUT', '/users/me/cover', { body: fd, timeout: 60000, tries: 1 }); feito = true; break; } catch (e) { ultimo = e; if (e?.status && e.status !== 400 && e.status !== 422) break; } }
        if (!feito) throw ultimo;
      }
      await recarregar(); avisar(capa ? 'Foto de capa actualizada.' : 'Foto de perfil actualizada.', 'ok');
    } catch (e) { avisar(e?.message || 'Não foi possível enviar a imagem.', 'err'); }
  }
  function escolher(camara) {
    const el = refFoto.current; if (!el) return;
    tipo.current = pedido;
    if (camara) el.setAttribute('capture', pedido === 'capa' ? 'environment' : 'user'); else el.removeAttribute('capture');
    fechar(); el.click();
  }

  const nome = pedido === 'capa' ? 'foto de capa' : 'foto de perfil';
  const url = pedido === 'capa' ? user.coverUrl || user.cover : user.avatarUrl;
  const campo = (k, rotulo, props) => <div className="fg"><label htmlFor={`ep-${k}`}>{rotulo}</label><input id={`ep-${k}`} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...props} /></div>;

  return (
    <>
      <input ref={refFoto} type="file" accept={TIPOS} hidden onChange={enviar} />
      {(pedido === 'capa' || pedido === 'avatar') && (
        <Camada fechar={fechar} titulo={pedido === 'capa' ? 'Foto de capa' : 'Foto de perfil'}>
          <div className="sheet-list">
            {url ? <button type="button" className="sheet-item" onClick={() => { fechar(); ver(cld(url, 1600)); }}><Icone n="eye" s={20} w={1.8} /><span className="sheet-item-label">Ver {nome}</span></button> : null}
            <button type="button" className="sheet-item" onClick={() => escolher(false)}><Icone n="image" s={20} w={1.8} /><span className="sheet-item-label">Trocar {nome}</span></button>
            <button type="button" className="sheet-item" onClick={() => escolher(true)}><Icone n="camera" s={20} w={1.8} /><span className="sheet-item-label">Usar a câmara</span></button>
          </div>
        </Camada>
      )}
      {pedido === 'editar' && (
        <Camada fechar={fechar} titulo="Editar perfil">{barraF}
          {campo('name', 'Nome', { autoComplete: 'name', maxLength: 100, placeholder: 'O seu nome' })}
          <div className="fg"><label htmlFor="ep-bio">Sobre mim</label><textarea id="ep-bio" rows={3} maxLength={240} placeholder="Fale um pouco sobre si..." value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /><div className={`field-counter${f.bio.length >= 240 ? ' field-counter--full' : f.bio.length >= 200 ? ' field-counter--near' : ''}`}>{f.bio.length}/240</div></div>
          {campo('phone', 'Telefone', { type: 'tel', inputMode: 'tel', autoComplete: 'tel', placeholder: '+258 8X XXX XXXX' })}
          {campo('location', 'Localização', { placeholder: 'Ex: Maputo, Moçambique' })}
          <div className="u-flex-g9"><button type="button" className="btn btn-primary u-flex1" disabled={busy} onClick={guardar}><Icone n="check" s={15} w={2.4} /> Guardar</button><button type="button" className="btn btn-ghost" onClick={fechar}>Cancelar</button></div>
          <div className="u-flex-g9" style={{ marginTop: 10 }}><button type="button" className="btn btn-soft btn-sm u-flex1" onClick={() => pedir('info')}>Informações da conta</button><button type="button" className="btn btn-soft btn-sm u-flex1" onClick={() => pedir('addr')}>Endereço de levantamento</button></div>
        </Camada>
      )}
      {pedido === 'info' && (
        <Camada fechar={fechar} titulo="Informações da conta">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Info ico="user" rotulo="Nome" valor={user.name} /><Info ico="envelope" rotulo="Email" valor={user.email} />
            {user.phone ? <Info ico="chat" rotulo="Telefone" valor={user.phone} /> : null}{user.location ? <Info ico="pin" rotulo="Localização" valor={user.location} /> : null}
            <Info ico="clock" rotulo="Membro desde" valor={user.createdAt ? new Date(user.createdAt).toLocaleDateString('pt-MZ', { day: '2-digit', month: 'short', year: 'numeric' }) : ''} />
          </div>
        </Camada>
      )}
      {pedido === 'addr' && (
        <Camada fechar={fechar} titulo="Endereço de levantamento">
          <p style={{ fontSize: 13, color: 'var(--t3)', marginBottom: 14 }}>Usado para entregas e para os compradores saberem onde levantar as suas encomendas.</p>
          <div className="fg"><label htmlFor="pa-addr">Endereço</label><input id="pa-addr" value={endereco} placeholder="Ex: Maputo, Malanga, Av. Julius Nyerere" onChange={(e) => setEndereco(e.target.value)} /></div>
          <div className="u-flex-g9"><button type="button" className="btn btn-primary u-flex1" disabled={busy} onClick={guardarEndereco}>Guardar</button><button type="button" className="btn btn-ghost" onClick={fechar}>Cancelar</button></div>
        </Camada>
      )}
    </>
  );
}
