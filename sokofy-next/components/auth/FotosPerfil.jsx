'use client';
import { useRef, useState } from 'react';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { cld } from '@/lib/format';
import { comprimir, validarImagem } from '@/lib/imagem';
import Icone from '@/components/Icone';

// Foto de perfil (PUT /users/me, campo "avatar") e capa (PUT /users/me/cover, campo "cover"; se o servidor rejeitar o campo, tenta "image" e "file", como o vanilla).
export default function FotosPerfil() {
  const { user, recarregar } = useSession();
  const [ocupado, setOcupado] = useState(''), [erro, setErro] = useState(''), [ok, setOk] = useState('');
  const refA = useRef(null), refC = useRef(null);

  async function enviar(tipo, ev) {
    const file = ev.target.files?.[0]; ev.target.value = '';
    if (!file || ocupado) return;
    setErro(''); setOk('');
    const m = await validarImagem(file, 15); if (m) return setErro(m);
    setOcupado(tipo);
    try {
      const blob = await comprimir(file, tipo === 'capa' ? 1600 : 800, 0.85);
      const nome = blob.name || file.name || (tipo === 'capa' ? 'cover.jpg' : 'avatar.jpg');
      if (tipo === 'avatar') { const fd = new FormData(); fd.append('avatar', blob, nome); await request('PUT', '/users/me', { body: fd, timeout: 60000, tries: 1 }); }
      else {
        let ultimo = null, feito = false;
        for (const campo of ['cover', 'image', 'file']) {
          try { const fd = new FormData(); fd.append(campo, blob, nome); await request('PUT', '/users/me/cover', { body: fd, timeout: 60000, tries: 1 }); feito = true; break; }
          catch (e) { ultimo = e; if (e?.status && e.status !== 400 && e.status !== 422) break; } // só insiste se o campo foi o problema
        }
        if (!feito) throw ultimo;
      }
      await recarregar();
      setOk(tipo === 'capa' ? 'Foto de capa actualizada.' : 'Foto de perfil actualizada.');
    } catch (e) { setErro(e?.message || 'Não foi possível enviar a imagem.'); }
    setOcupado('');
  }
  const foto = user?.avatarUrl, capa = user?.coverUrl;
  return (
    <section aria-label="Fotos do perfil" style={{ marginBottom: 16 }}>
      <div className="nx-capa" style={capa ? { backgroundImage: `url('${cld(capa, 1200).replace(/'/g, '%27')}')` } : undefined} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: -26, padding: '0 8px' }}>
        {foto ? <img className="nx-av" src={cld(foto, 160)} alt="" width="64" height="64" style={{ width: 64, height: 64, border: '3px solid var(--surf)' }} /> : <span className="nx-av" aria-hidden="true" style={{ width: 64, height: 64 }}>{(user?.name || '?').charAt(0).toUpperCase()}</span>}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 26 }}>
          <button type="button" className="btn btn-outline" disabled={!!ocupado} onClick={() => refA.current?.click()}><Icone n="camera" s={16} w={2} /> {ocupado === 'avatar' ? 'A enviar…' : 'Mudar foto'}</button>
          <button type="button" className="btn btn-outline" disabled={!!ocupado} onClick={() => refC.current?.click()}><Icone n="image" s={16} w={2} /> {ocupado === 'capa' ? 'A enviar…' : 'Mudar capa'}</button>
        </div>
      </div>
      <input ref={refA} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => enviar('avatar', e)} />
      <input ref={refC} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => enviar('capa', e)} />
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {ok && <p className="u-caption" role="status">{ok}</p>}
    </section>
  );
}
