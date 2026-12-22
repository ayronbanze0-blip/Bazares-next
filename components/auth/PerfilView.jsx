'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { cld } from '@/lib/format';
import { avisar } from '@/lib/avisos';
import { confirmar } from '@/lib/camadas';
import { comprimir, validarImagem } from '@/lib/imagem';
import Camada from '@/components/ui/Camada';
import Icone from '@/components/Icone';
import PrefsNotificacoes from './PrefsNotificacoes';

// Perfil = profile.html do www (ronda 208c): cabeçalho, cartão com capa/avatar/chips, "Complete o seu perfil", e listas em secções
// dobráveis (bzFold, estado em bz_pf_groups; a primeira abre por defeito). CSS em app/perfil/perfil.css (prefixo .pg-pf).
const AV = ['#0069B0', '#6D28D9', '#1D4ED8', '#E11D48', '#C2410C', '#0E7490', '#004E86', '#4C1D95'];
const META = { Conta: ['user', 'Dados, moradas e verificação'], Atividade: ['clock', 'Amigos, pedidos, carteira e mais'], 'A minha loja': ['store', 'Produtos, finanças e ranking'], 'Vender no Sokofy': ['store', 'Abra a sua loja'], Preferências: ['settings', 'Notificações, privacidade e segurança'], 'Suporte e legal': ['support', 'Ajuda, termos e sair'] };
const ler = () => { try { return JSON.parse(localStorage.getItem('bz_pf_groups') || '{}') || {}; } catch { return {}; } };

function Dobra({ id, rotulo, n, aberta, children }) {
  const [on, setOn] = useState(!!aberta);
  useEffect(() => { const st = ler(); if (id in st) setOn(!!st[id]); }, [id]);
  const [ico, sum] = META[rotulo] || ['folder', ''];
  function alternar() {
    const v = !on; setOn(v);
    try { const s = ler(); s[id] = v; localStorage.setItem('bz_pf_groups', JSON.stringify(s)); } catch {}
  }
  return (
    <div className={`bz-fold${on ? ' open' : ''}`} data-fold={id}>
      <button type="button" className="bz-fold-h" aria-expanded={on} onClick={alternar}>
        <span className="bz-fold-ico"><Icone n={ico} s={18} w={1.8} /></span>
        <span className="bz-fold-t"><b>{rotulo}</b>{sum ? <small>{sum}</small> : null}</span>
        {n ? <span className="bz-fold-n">{n}</span> : null}
        <span className="bz-fold-chev"><Icone n="chevronDown" s={16} w={2} /></span>
      </button>
      <div className="bz-fold-b"><div className="bz-fold-in">{children}</div></div>
    </div>
  );
}
const Linha = ({ ico, rotulo, aoClicar, perigo }) => (
  <button type="button" className={`pf-row${perigo ? ' danger' : ''}`} onClick={aoClicar}>
    <span className="pf-row-ico"><Icone n={ico} s={18} /></span><span className="pf-row-label">{rotulo}</span><span className="pf-row-chev"><Icone n="arrowRight" s={16} w={2.4} /></span>
  </button>
);
const Info = ({ ico, rotulo, valor }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, background: 'var(--surf3)', borderRadius: 'var(--r)', border: '1px solid var(--brd)' }}>
    <span style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--b-50)', color: 'var(--b-600)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icone n={ico} s={16} /></span>
    <div><div style={{ fontSize: 11, color: 'var(--t3)', textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 700 }}>{rotulo}</div><div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--text)', overflowWrap: 'anywhere' }}>{valor || 'Não indicado'}</div></div>
  </div>
);

export default function PerfilView() {
  const { user, sair, recarregar } = useSession();
  const router = useRouter(), params = useSearchParams();
  const [cam, setCam] = useState(''), [moradas, setMoradas] = useState(null), [escuro, setEscuro] = useState(false);
  const [f, setF] = useState({ name: '', bio: '', phone: '', location: '' }), [erro, setErro] = useState(''), [busy, setBusy] = useState(false);
  const refA = useRef(null), refC = useRef(null);
  const ir = (h) => router.push(h);
  const mais = (id) => { try { sessionStorage.setItem('bz_mais_goto', id); } catch {} router.push('/mais'); };

  useEffect(() => { setEscuro(document.documentElement.getAttribute('data-theme') === 'dark'); }, []);
  useEffect(() => { request('GET', '/addresses').then((r) => setMoradas(r?.data?.addresses || [])).catch(() => {}); }, []);
  function abrirEditar() { setF({ name: user?.name || '', bio: user?.bio || '', phone: user?.phone || '', location: user?.location || '' }); setErro(''); setCam('editar'); }
  // Abre a edição quando vem ?edit=… (o Menu envia ?edit=1|info|addr).
  const edit = params.get('edit');
  useEffect(() => { if (!user || !edit) return undefined; const t = setTimeout(() => { if (edit === 'info') setCam('info'); else if (edit === 'addr') router.push('/definicoes'); else abrirEditar(); }, 250); return () => clearTimeout(t); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [edit, !!user]);
  if (!user) return null;

  const foto = user.avatarUrl || user.photoUrl || null, capa = user.coverUrl || user.cover || null;
  const papel = user.role === 'ADMIN' ? 'Administrador' : user.role === 'REVENDEDOR' ? 'Revendedor' : user.bazar ? 'Vendedor' : 'Comprador';
  const slugLoja = user.bazar?.slug || user.bazar?.id;
  const ini = ((user.name || '?').replace(/[^\p{L}\p{N} ]/gu, '') || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
  let h = 0; for (const c of user.name || '?') h += c.charCodeAt(0);

  async function enviar(tipo, ev) {
    const file = ev.target.files?.[0]; ev.target.value = ''; if (!file) return;
    const m = await validarImagem(file, 5); if (m) return avisar(m, 'warn');
    try {
      const blob = await comprimir(file, tipo === 'capa' ? 1600 : 800, 0.85), nome = blob.name || file.name || 'foto.jpg';
      if (tipo === 'avatar') { const fd = new FormData(); fd.append('avatar', blob, nome); await request('PUT', '/users/me', { body: fd, timeout: 60000, tries: 1 }); }
      else {
        let ultimo = null, feito = false;
        for (const campo of ['cover', 'image', 'file']) { try { const fd = new FormData(); fd.append(campo, blob, nome); await request('PUT', '/users/me/cover', { body: fd, timeout: 60000, tries: 1 }); feito = true; break; } catch (e) { ultimo = e; if (e?.status && e.status !== 400 && e.status !== 422) break; } }
        if (!feito) throw ultimo;
      }
      await recarregar(); avisar(tipo === 'capa' ? 'Foto de capa actualizada.' : 'Foto de perfil actualizada.', 'ok');
    } catch (e) { avisar(e?.message || 'Não foi possível enviar a imagem.', 'err'); }
  }
  async function guardar(e) {
    e.preventDefault(); if (busy) return;
    if (f.name.trim().length < 2) return setErro('Escreva o seu nome.');
    setErro(''); setBusy(true);
    try { await request('PUT', '/users/me', { body: { name: f.name.trim(), bio: f.bio, phone: f.phone, location: f.location } }); await recarregar(); setCam(''); avisar('Perfil actualizado.', 'ok'); }
    catch (err) { setErro(err?.message || 'Não foi possível guardar.'); }
    setBusy(false);
  }
  function tema() { const html = document.documentElement, novo = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; html.setAttribute('data-theme', novo); try { localStorage.setItem('bz_theme', novo); } catch {} setEscuro(novo === 'dark'); }
  async function terminar() { if (await confirmar('Vai terminar a sessão neste dispositivo. Terá de iniciar sessão novamente para voltar a entrar na sua conta.', { titulo: 'Terminar sessão?', confirmar: 'Terminar', cancelar: 'Ficar na conta', perigo: true })) { await sair(); router.replace('/'); } }

  const passos = [
    { ok: !!user.avatarUrl, l: 'Adicionar foto de perfil', go: abrirEditar }, { ok: !!(user.bio && String(user.bio).trim()), l: 'Escrever uma breve apresentação', go: abrirEditar },
    { ok: !!user.phone, l: 'Indicar o seu telefone', go: abrirEditar }, { ok: !!user.location, l: 'Indicar a sua localização', go: abrirEditar },
    ...(moradas ? [{ ok: moradas.length > 0, l: 'Guardar uma morada de entrega', go: () => mais('addr') }] : []),
    { ok: !!user.bazar, l: 'Criar o seu Bazar e vender', go: () => ir('/meu-bazar') },
  ];
  const feitos = passos.filter((p) => p.ok).length, pct = Math.round((feitos / passos.length) * 100), faltam = passos.filter((p) => !p.ok);
  const L = (ico, rotulo, aoClicar, perigo) => <Linha key={rotulo} ico={ico} rotulo={rotulo} aoClicar={aoClicar} perigo={perigo} />;
  const conta = [L('envelope', 'Informações da conta', () => setCam('info')), L('user', 'Editar perfil', abrirEditar), L('home', 'Endereço de levantamento', () => ir('/definicoes')), ...(user.bazar ? [L('store', 'Ver loja pública', () => ir(`/loja/${slugLoja}`))] : []), L('pin', 'Moradas de entrega', () => mais('addr')), L('check', 'Verificação da conta', () => mais('verif')), L('sparkle', user.isPremium ? 'Gerir Premium' : 'Torna-te Premium', () => ir('/premium'))];
  const actividade = [L('users', 'Amigos', () => ir('/amigos')), L('heart', 'Favoritos', () => ir('/favoritos')), L('box', 'Os meus pedidos', () => ir('/encomendas')), L('wallet', 'Carteira', () => ir('/carteira')), L('bookmark', 'Guardados', () => mais('saved')), L('flame', 'Comunidades', () => ir('/comunidades')), L('send', 'Convidar amigos', () => ir('/convites')), L('image', 'Os meus posts', () => ir('/meu-feed')), L('type', 'Rascunhos', () => ir('/rascunhos')), L('clock', 'Vistos recentemente', () => mais('recent')), L('refresh', 'Comprar de novo', () => mais('again')), L('percent', 'Ofertas e promoções', () => mais('deals')), L('sliders', 'Comparar produtos', () => ir('/comparar')), L('cart', 'Lista de compras', () => ir('/lista')), L('flag', 'As minhas disputas', () => mais('disp'))];
  const loja = user.bazar
    ? [L('grid', 'Meus produtos', () => ir('/meus-produtos')), L('pulse', 'Finanças da loja', () => ir('/financas')), L('pencil', 'Editar Bazar', () => ir('/meu-bazar')), L('trophy', 'Ranking de lojas', () => ir('/ranking')), L('bars', 'Painel da loja', () => ir('/dashboard')), L('tag', 'Os meus cupões', () => mais('scoup')), L('megaphone', 'Promoções', () => mais('promo')), L('compass', 'Zonas de entrega', () => mais('zones')), L('star', 'Avaliações recebidas', () => mais('rrev'))]
    : [L('plus', 'Criar a minha loja', () => ir('/meu-bazar'))];
  const prefs = [L('bell', 'Notificações', () => setCam('notif')), L('eye', 'Privacidade', () => ir('/definicoes')), L('lock', 'Segurança', () => ir('/definicoes'))];
  const suporte = [L('support', 'Central de ajuda', () => ir('/suporte')), L('chat', 'Falar com o suporte', () => ir('/suporte')), L('clipboard', 'Termos e condições', () => ir('/termos')), L('rotateLeft', 'Política de reembolso', () => ir('/reembolsos')), L('logout', 'Sair da conta', terminar, true)];
  const grupo = (id, rotulo, linhas, extra, i) => <Dobra key={id} id={`pf-${rotulo}`} rotulo={rotulo} n={linhas.length + (extra ? 2 : 0)} aberta={i === 0}><div className="card pf-list">{linhas.slice(0, extra ? 3 : linhas.length)}{extra}{extra ? linhas.slice(3) : null}</div></Dobra>;
  const interruptor = (
    <div className="pf-row pf-switch-row" key="escuro"><span className="pf-row-ico"><Icone n="moon" s={18} /></span><span className="pf-row-label">Modo escuro</span>
      <span className="switch"><input type="checkbox" id="pf-dark" checked={escuro} onChange={tema} /><span className="switch__track" /><span className="switch__thumb" /></span></div>
  );

  return (
    <div id="view" className="pg-body pg-pf">
      <div className="pf-header"><h1>Perfil</h1><button className="pf-header-btn" onClick={() => ir('/definicoes')} aria-label="Definições"><Icone n="settings" s={17} /></button></div>

      <div className="card pf-card pfp">
        <div className="pfp-cover" id="pfp-cover" onClick={() => refC.current?.click()} style={capa ? { backgroundImage: `url('${cld(capa, 900).replace(/'/g, '%27')}')` } : undefined}>
          <button type="button" className="cover-edit-btn" aria-label="Alterar foto de capa" onClick={(e) => { e.stopPropagation(); refC.current?.click(); }}><Icone n="camera" s={16} w={2} /><span>Capa</span></button>
        </div>
        <div className="pfp-body">
          <div className="pf-avatar-wrap" onClick={() => refA.current?.click()} title="Foto de perfil">
            {foto ? <img loading="lazy" decoding="async" src={cld(foto, 144)} alt="" className="avatar" style={{ width: 72, height: 72, objectFit: 'cover' }} /> : <span className="avatar" style={{ width: 72, height: 72, display: 'inline-grid', placeItems: 'center', fontSize: 28, fontWeight: 700, color: '#fff', background: AV[h % AV.length], borderRadius: '50%' }}>{ini}</span>}
            <div className="pf-avatar-edit"><Icone n="camera" s={11} w={2.4} /></div>
          </div>
          <input ref={refA} type="file" id="avatar-input" accept="image/jpeg,image/jpg,image/png,image/webp" hidden onChange={(e) => enviar('avatar', e)} />
          <input ref={refC} type="file" accept="image/jpeg,image/jpg,image/png,image/webp" hidden onChange={(e) => enviar('capa', e)} />
          <div className="pfp-id">
            <div className="pf-name">{user.name}</div>
            <div className="pf-handle">@{user.username || (user.email || '').split('@')[0]}</div>
            <div className="pf-chips"><span className="pf-chip"><Icone n={user.bazar ? 'store' : 'user'} s={11} w={2.2} />{papel}</span>{user.isPremium ? <span className="pf-chip prem"><Icone n="star" s={11} w={2.2} />Premium</span> : null}</div>
          </div>
        </div>
        <div className="pfp-acts">
          <button className="btn btn-primary btn-sm" onClick={() => ir(`/pessoa/${user.username || user.id}`)}>Perfil pessoal</button>
          <button className="btn btn-ghost btn-sm" onClick={abrirEditar}>Editar</button>
          {user.bazar ? <button className="btn btn-ghost btn-sm" onClick={() => ir(`/loja/${slugLoja}`)}>Loja</button> : null}
        </div>
      </div>

      <div id="pf-complete-slot">
        {feitos < passos.length && (
          <div className="card pfc">
            <div className="pfc-top"><div className="pfc-ring" style={{ '--p': pct }}><span>{pct}%</span></div><div><b>Complete o seu perfil</b><small>{feitos} de {passos.length} passos concluídos</small></div></div>
            <div className="pfc-list">{faltam.slice(0, 3).map((p) => <button key={p.l} type="button" className="pfc-item" onClick={p.go}><span className="pfc-dot" />{p.l}<em>Fazer</em></button>)}</div>
          </div>
        )}
      </div>

      {grupo('conta', 'Conta', conta, null, 0)}
      {grupo('act', 'Atividade', actividade, null, 1)}
      {grupo('loja', user.bazar ? 'A minha loja' : 'Vender no Sokofy', loja, null, 2)}
      <Dobra id="pf-Preferências" rotulo="Preferências" n={prefs.length + 3}><div className="card pf-list">{prefs[0]}{prefs[1]}{prefs[2]}{interruptor}{L('settings', 'Todas as definições', () => ir('/definicoes'))}{L('sync', 'Sessões iniciadas', () => mais('sess'))}{L('folder', 'Os meus dados', () => mais('export'))}</div></Dobra>
      {grupo('sup', 'Suporte e legal', suporte, null, 4)}

      {cam === 'info' && (
        <Camada fechar={() => setCam('')} titulo="Informações da conta">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Info ico="user" rotulo="Nome" valor={user.name} /><Info ico="envelope" rotulo="Email" valor={user.email} />
            {user.phone ? <Info ico="chat" rotulo="Telefone" valor={user.phone} /> : null}{user.location ? <Info ico="pin" rotulo="Localização" valor={user.location} /> : null}
            <Info ico="clock" rotulo="Membro desde" valor={user.createdAt ? new Date(user.createdAt).toLocaleDateString('pt-MZ', { day: '2-digit', month: 'short', year: 'numeric' }) : ''} />
          </div>
        </Camada>
      )}
      {cam === 'editar' && (
        <Camada fechar={() => setCam('')} titulo="Editar perfil">
          <form onSubmit={guardar} noValidate className="u-flex-col-g9">
            {erro ? <div className="alert a-err" role="alert">{erro}</div> : null}
            <label className="field-label">Nome<input className="input" value={f.name} maxLength={100} autoComplete="name" onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
            <label className="field-label">Sobre mim<textarea className="input" rows={3} maxLength={300} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></label>
            <label className="field-label">Telefone<input className="input" type="tel" inputMode="tel" autoComplete="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
            <label className="field-label">Localização<input className="input" value={f.location} autoComplete="address-level2" onChange={(e) => setF({ ...f, location: e.target.value })} /></label>
            <button className="btn btn-primary btn-block" type="submit" disabled={busy}>{busy ? 'A guardar…' : 'Guardar'}</button>
          </form>
        </Camada>
      )}
      {cam === 'notif' && <Camada fechar={() => setCam('')} titulo="Notificações"><PrefsNotificacoes /></Camada>}
    </div>
  );
}
