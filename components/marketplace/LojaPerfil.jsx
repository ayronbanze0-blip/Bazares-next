'use client';
import SeloSoko from '@/components/ecossistema/SeloSoko';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { avisar } from '@/lib/avisos';
import { cld, logoDaLoja, shortLocation, mt } from '@/lib/format';
import { estiloDe, falaEmNomeProprio, ofertaDe, primeiroNome } from '@/lib/estilos';
import Icone from '@/components/Icone';
import Camada from '@/components/ui/Camada';
import { useRouter } from 'next/navigation';
import { registarMenuPagina } from '@/lib/menu-pagina';
import { criarMapaPin } from '@/lib/mapa';
import { partilharLigacao } from '@/lib/partilhar';
import { FolhaDenuncia, FolhaBloquear } from '@/components/social/Moderacao';
import Visor from '@/components/ui/Visor';
import MenuFoto from '@/components/ui/MenuFoto';
import { comprimir } from '@/lib/imagem';
import AvatarLoja from '@/components/marketplace/AvatarLoja';
import ContactoWhatsapp from '@/components/marketplace/ContactoWhatsapp';
import CompletudeLoja from '@/components/mente/CompletudeLoja';
import ListaPessoas from '@/components/social/ListaPessoas';
import AnunciosLista from '@/components/social/AnunciosLista';
import AccoesUtilizador from '@/components/social/AccoesUtilizador';

// Porte de www/bazar.html (DOM .bzm-*; CSS em app/loja/[slug]/vanilla.css). A página (servidor) traz a loja e a grelha de
// produtos (children); aqui ficam o cabeçalho, seguir, recomendar, separadores e as acções, que precisam de sessão.
// Diferença: mudar capa/foto faz-se em /meu-bazar (o vanilla tinha um menu de fotos na própria página).

const medalha = (v = 0) => (v > 50 ? ['ouro', 'Ouro'] : v >= 30 ? ['prata', 'Prata'] : ['bronze', 'Bronze']);
const dataPt = (d) => { try { return d ? new Date(d).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Não indicado'; } catch { return 'Não indicado'; } };

function Polegares({ vendedorId, positivos, negativos }) {
  const { logado, user } = useSession();
  const [c, setC] = useState({ up: Number(positivos) || 0, down: Number(negativos) || 0 }), [meu, setMeu] = useState(null), [busy, setBusy] = useState(false);
  if (!vendedorId) return null;
  async function votar(thumb) {
    if (!logado) return avisar('Entre para recomendar esta loja.', 'warn');
    if (user?.id === vendedorId) return avisar('Não pode votar na sua própria loja.', 'warn');
    if (busy) return; setBusy(true);
    try { const d = (await request('POST', `/users/${encodeURIComponent(vendedorId)}/thumb`, { body: { thumb } }))?.data || {}; setC({ up: Number(d.thumbsUp ?? c.up), down: Number(d.thumbsDown ?? c.down) }); setMeu(thumb); }
    catch (e) { avisar(e?.message || 'Não foi possível registar.', 'err'); }
    setBusy(false);
  }
  return (
    <div className="thumb-btns">
      <button type="button" className={`thumb-btn${meu === 'up' ? ' on-up' : ''}`} aria-label="Recomendar loja" disabled={busy} onClick={() => votar('up')}><svg className="ico-inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3z" /><path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" /></svg> <span className="tu">{c.up}</span></button>
      <button type="button" className={`thumb-btn${meu === 'down' ? ' on-down' : ''}`} aria-label="Não recomendar loja" disabled={busy} onClick={() => votar('down')}><svg className="ico-inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3z" /><path d="M17 2h3a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-3" /></svg> <span className="td">{c.down}</span></button>
    </div>
  );
}

function Avaliacoes({ chave, fechar }) {
  const [l, setL] = useState(null), [erro, setErro] = useState('');
  useEffect(() => {
    let v = true;
    request('GET', `/bazars/${encodeURIComponent(chave)}/reviews`).then((r) => { const d = r?.data || {}; v && setL(Array.isArray(d) ? d : d.items || d.reviews || []); }).catch((e) => { if (v) { setErro(e?.message || 'Não foi possível carregar.'); setL([]); } });
    return () => { v = false; };
  }, [chave]);
  return (
    <Camada variante="sheet" titulo="Avaliações da loja" fechar={fechar}>
      {l === null ? <div className="u-caption" style={{ padding: 18, textAlign: 'center' }}>A carregar…</div>
        : erro ? <div className="empty"><h3>Não foi possível carregar</h3><p>{erro}</p></div>
        : !l.length ? <div className="empty"><h3>Ainda sem avaliações</h3><p>As avaliações aparecem depois das primeiras compras.</p></div>
        : l.map((it, i) => { const u = it.user || it.buyer || it.author || it; const nm = u.name || u.username || 'Cliente'; const r = Math.round(it.rating || 0);
          return (
            <div key={it.id || i} style={{ display: 'flex', gap: 10, padding: '10px 2px', borderBottom: '1px solid var(--brd)' }}>
              <span style={{ width: 38, height: 38, borderRadius: '50%', background: 'var(--b-50)', color: 'var(--b-600)', display: 'grid', placeItems: 'center', fontWeight: 800, flex: 'none' }}>{nm.slice(0, 1).toUpperCase()}</span>
              <div style={{ minWidth: 0 }}><div style={{ fontWeight: 700, fontSize: 14 }}>{nm}</div>{r > 0 && <div style={{ color: 'var(--amb)', fontSize: 13, letterSpacing: 1 }}>{'★'.repeat(r)}{'☆'.repeat(5 - r)}</div>}{it.comment && <div style={{ fontSize: 13, color: 'var(--t2)', marginTop: 2, overflowWrap: 'anywhere' }}>{it.comment}</div>}</div>
            </div>
          ); })}
    </Camada>
  );
}

function PainelServicos({ lista, dono }) {
  if (lista === null) return <div className="u-caption" style={{ padding: 18, textAlign: 'center' }}>A carregar…</div>;
  if (!lista.length) return <div className="empty"><div className="empty-ico"><Icone n="tools" s={28} /></div><h3>Ainda sem serviços</h3>{dono && <Link className="btn btn-primary" href="/servicos/novo">Publicar o primeiro</Link>}</div>;
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 560, margin: '0 auto' }}>{lista.map((s) => (
    <Link key={s.id} href={`/servicos/${encodeURIComponent(s.slug || s.id)}`} className="card" style={{ display: 'flex', gap: 12, textDecoration: 'none', color: 'inherit' }}>
      {s.images?.[0]?.url && <img src={cld(s.images[0].url, 160)} alt="" width={72} height={72} loading="lazy" style={{ borderRadius: 10, objectFit: 'cover' }} />}
      <div style={{ minWidth: 0 }}><b>{s.name}</b>{Number(s.price) > 0 && <div className="u-meta">A partir de {mt(s.price)}</div>}<div className="u-caption" style={{ overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{s.description}</div></div>
    </Link>))}</div>;
}

function PainelPosts({ bazar }) {
  const [l, setL] = useState(null), [erro, setErro] = useState('');
  useEffect(() => { let v = true; request('GET', `/bazars/${encodeURIComponent(bazar.id)}/announcements`, { params: { limit: 30 } }).then((r) => v && setL(r?.data?.announcements || [])).catch((e) => { if (v) { setErro(e?.message || 'Não foi possível carregar.'); setL([]); } }); return () => { v = false; }; }, [bazar.id]);
  const s = bazar.seller || {};
  if (l === null) return <div className="u-caption" style={{ padding: 18, textAlign: 'center' }}>A carregar…</div>;
  if (erro) return <div className="empty"><h3>Não foi possível carregar</h3><p>{erro}</p></div>;
  if (!l.length) return <div className="empty"><div className="empty-ico"><Icone n="megaphone" s={28} /></div><h3>Ainda sem posts</h3></div>;
  const loja = { id: s.id, name: bazar.name, username: s.username, foto: logoDaLoja(bazar) };
  // Publicações feitas em pessoa aparecem com o nome e a foto de quem falou.
  return <AnunciosLista lista={l} autor={(a) => (a.publisherName ? { ...loja, name: a.publisherName, foto: s.avatarUrl || null } : loja)} />;
}

function PainelReels({ bazar }) {
  const [l, setL] = useState(null), [erro, setErro] = useState('');
  useEffect(() => { let v = true; request('GET', `/bazars/${encodeURIComponent(bazar.id)}/reels`, { params: { limit: 60 } }).then((r) => v && setL(r?.data?.reels || [])).catch((e) => { if (v) { setErro(e?.message || 'Não foi possível carregar.'); setL([]); } }); return () => { v = false; }; }, [bazar.id]);
  if (l === null) return <div className="u-caption" style={{ padding: 18, textAlign: 'center', gridColumn: '1/-1' }}>A carregar…</div>;
  if (erro) return <div style={{ gridColumn: '1/-1', padding: 30, textAlign: 'center', color: 'var(--t4)' }}>{erro}</div>;
  if (!l.length) return <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '40px 20px' }}><div style={{ color: 'var(--t4)', marginBottom: 10 }}><Icone n="video" s={32} w={1.5} /></div><h3>Ainda sem publicações</h3></div>;
  return l.map((rl) => (
    <Link key={rl.id} className="ig-tile" href={`/reels?reel=${encodeURIComponent(rl.id)}&bazar=${encodeURIComponent(bazar.id)}`}>
      {rl.videoUrl ? <video src={rl.videoUrl} muted playsInline preload="metadata" /> : rl.imageUrl ? <img decoding="async" src={cld(rl.imageUrl, 400)} alt="" loading="lazy" /> : null}
      <span className="ig-tile-kind"><Icone n={rl.videoUrl ? 'video' : 'image'} s={16} w={2} /></span>
      {rl.images?.length > 1 && <span style={{ position: 'absolute', top: 8, left: 8, background: 'rgba(0,0,0,.55)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '2px 6px', borderRadius: 8, zIndex: 2 }}>{rl.images.length} fotos</span>}
      {rl.text && <div className="ig-tile-caption">{rl.text}</div>}
    </Link>
  ));
}

const Info = ({ ic, l, v }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 11, background: 'var(--surf3)', borderRadius: 'var(--r)', border: '1px solid var(--brd)' }}>
    <span style={{ width: 32, height: 32, borderRadius: 10, background: 'var(--b-50)', color: 'var(--b-600)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icone n={ic} s={15} /></span>
    <div><div style={{ fontSize: 11, color: 'var(--t3)', textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 700 }}>{l}</div><div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text)' }}>{v || 'Não indicado'}</div></div>
  </div>
);

// O mapa só carrega quando a pessoa pede, para poupar dados.
function MapaBanca({ lat, lng }) {
  const caixa = useRef(null), [ver, setVer] = useState(false), [falhou, setFalhou] = useState(false);
  useEffect(() => {
    if (!ver) return;
    let vivo = true, m = null;
    criarMapaPin(caixa.current, { lat: Number(lat), lng: Number(lng) }).then((x) => { if (vivo) m = x; else x.remover(); }).catch(() => vivo && setFalhou(true));
    return () => { vivo = false; m?.remover(); };
  }, [ver, lat, lng]);
  if (!ver) return <button type="button" className="btn btn-soft btn-block" onClick={() => setVer(true)}>Mostrar mapa</button>;
  return falhou ? <p className="u-caption">Não foi possível carregar o mapa.</p> : <div ref={caixa} style={{ height: 220, borderRadius: 12, overflow: 'hidden' }} />;
}

function PainelSobre({ b }) {
  const [mais, setMais] = useState(false);
  const d = b.description || '', longa = d.length > 220;
  return (
    <>
      <div className="card u-mb-14">
        <h4 className="u-mb-10"><Icone n="clipboard" s={16} /> Descrição</h4>
        <p className={`ig-desc${longa && !mais ? ' truncated' : ''}`} style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--t2)', margin: 0, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{d || 'Esta loja ainda não tem descrição.'}</p>
        {longa && <button type="button" className="ig-desc-more" onClick={() => setMais(!mais)}>{mais ? 'Ver menos' : 'Ver mais'}</button>}
      </div>
      <div className="card u-mb-14">
        <h4 className="u-mb-12"><Icone n="pin" s={16} /> Informação</h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          {b.category && <Info ic="grid" l="Categoria" v={b.category} />}
          {b.location && <Info ic="pin" l="Localização" v={<a className="nx-link" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.location + ', Moçambique')}`}>{b.location} · Ver no mapa</a>} />}
          <Info ic="clock" l="No Sokofy desde" v={dataPt(b.createdAt)} />
        </div>
      </div>
      {b.latitude != null && b.longitude != null && (
        <div className="card">
          <div className="sh-row u-mb-10"><h4 style={{ marginBottom: 0 }}><Icone n="pin" s={16} /> Localização da banca</h4>
            <a className="btn btn-soft btn-xs" href={`https://www.google.com/maps/dir/?api=1&destination=${b.latitude},${b.longitude}`} target="_blank" rel="noopener noreferrer"><Icone n="send" s={13} w={2} /> Direções</a></div>
          <MapaBanca lat={b.latitude} lng={b.longitude} />
        </div>
      )}
    </>
  );
}

export default function LojaPerfil({ bazar: b, children }) {
  const { pronto, logado, user } = useSession();
  const s = b.seller || {}, dono = !!user?.id && user.id === (s.id || b.sellerId), vendId = s.id || b.sellerId;
  const router = useRouter();
  // Fotos da loja (bzmLogoMenu / bzmCoverMenu): ver; o dono também troca.
  const [nova, setNova] = useState({}), [menuF, setMenuF] = useState(''), [vista, setVista] = useState('');
  const logo = nova.logo || logoDaLoja(b), capa = nova.capa || b.coverUrl || b.bannerUrl;
  const ficheiro = useRef(null), alvo = useRef('logo');
  const trocar = (camara) => {
    const el = ficheiro.current; alvo.current = menuF === 'capa' ? 'banner' : 'logo';
    if (camara) el.setAttribute('capture', camara); else el.removeAttribute('capture');
    el.click();
  };
  async function enviarFoto(e) {
    const file = e.target.files?.[0], campo = alvo.current; e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) return avisar('Use uma imagem JPG, PNG ou WEBP.', 'warn');
    if (file.size > 15 * 1024 * 1024) return avisar('A imagem deve ter no máximo 15MB.', 'warn');
    try {
      const fd = new FormData(); fd.append(campo, await comprimir(file, campo === 'logo' ? 800 : 1600));
      const loja = (await request('PUT', '/bazars/me', { body: fd, timeout: 60000, tries: 1 }))?.data?.bazar || {};
      setNova((n) => ({ ...n, ...(campo === 'logo' ? { logo: logoDaLoja(loja) || URL.createObjectURL(file) } : { capa: loja.bannerUrl || loja.coverUrl || URL.createObjectURL(file) }) }));
      avisar(campo === 'logo' ? 'Foto da loja actualizada.' : 'Capa da loja actualizada.', 'ok'); router.refresh();
    } catch (er) { avisar(er?.message || 'Não foi possível enviar a imagem.', 'err'); }
  }
  const abrir = (qual, url) => (url || dono ? { role: 'button', tabIndex: 0, 'aria-label': qual === 'capa' ? 'Foto de capa' : 'Foto de perfil', style: { cursor: 'pointer' }, onClick: () => setMenuF(qual), onKeyDown: (e) => { if (e.key === 'Enter') setMenuF(qual); } } : {});
  const [seg, setSeg] = useState(!!b.isFollowing), [n, setN] = useState(Number(b.followerCount) || 0);
  const est = estiloDe(b), oferta = ofertaDe(b), eu = falaEmNomeProprio(b), quem = eu ? primeiroNome(b.seller?.name) : '';
  const nProd = b.productCount ?? b.products?.length ?? 0;
  const primeira = oferta === 'servicos' ? 'servicos' : oferta === 'historias' ? 'anuncios' : 'produtos';
  const [lista, setLista] = useState(''), [aba, setAba] = useState(primeira), [vistas, setVistas] = useState({ [primeira]: true });
  const [servicos, setServicos] = useState(null);
  useEffect(() => {
    if (oferta !== 'servicos') return;
    let vivo = true;
    request('GET', '/services', { params: { seller: vendId } }).then((r) => vivo && setServicos((r?.data?.services || []).filter((x) => x.sellerId === vendId))).catch(() => vivo && setServicos([]));
    return () => { vivo = false; };
  }, [oferta, vendId]);
  const ocupado = useRef(false), abas = useRef(null);
  const [tier, rotulo] = b.badge?.tier ? [String(b.badge.tier).toLowerCase(), b.badge.label] : medalha(b.monthlySales || 0);
  const nome = encodeURIComponent(b.slug || b.id), entrar = `/entrar?next=${encodeURIComponent(`/loja/${b.slug || b.id}`)}`;

  const [folha, setFolha] = useState(''), accoes = useRef(null);
  accoes.current = () => {
    const exigir = (f) => () => (logado ? f() : router.push(entrar));
    const partilhar = { ico: 'send', label: 'Sugerir a um amigo', run: () => partilharLigacao(b.name, window.location.href) };
    if (dono) return [{ ico: 'pencil', label: 'Editar a minha loja', ir: '/meu-bazar', run: () => router.push('/meu-bazar') }, { ico: 'box', label: 'Publicar produto', run: () => router.push('/novo-produto') }, partilhar];
    return [
      { ico: seg ? 'userMinus' : 'userPlus', label: seg ? 'Deixar de seguir' : 'Seguir loja', run: exigir(alternar) },
      vendId && { ico: 'chat', label: quem ? `Falar com ${quem}` : est && oferta !== 'produtos' ? 'Enviar mensagem' : 'Falar com o vendedor', run: exigir(() => router.push(`/conversas/com/${vendId}`)) },
      vendId && { ico: 'user', label: 'Ver perfil do vendedor', run: () => router.push(`/pessoa/${vendId}`) },
      partilhar,
      { ico: 'flag', label: 'Denunciar loja', danger: true, run: exigir(() => setFolha('denuncia')) },
      vendId && { ico: 'slash', label: 'Bloquear vendedor', danger: true, run: exigir(() => setFolha('bloquear')) },
    ];
  };
  useEffect(() => registarMenuPagina(() => accoes.current()), []);

  useEffect(() => {
    if (!pronto || !logado) return;
    request('GET', `/bazars/${encodeURIComponent(b.id)}/follow-status`).then((r) => { const d = r?.data || {}; setSeg(!!(d.following ?? d.isFollowing)); if (d.followerCount != null) setN(Number(d.followerCount)); }).catch(() => {});
  }, [pronto, logado, b.id]);

  async function alternar() {
    if (ocupado.current) return; ocupado.current = true;
    const antes = [seg, n], novo = !seg;
    setSeg(novo); setN(Math.max(0, n + (novo ? 1 : -1)));
    try { const d = (await request('POST', `/bazars/${encodeURIComponent(b.id)}/follow`, { body: {} }))?.data || {}; if (d.following != null) setSeg(!!d.following); if (d.followerCount != null) setN(Number(d.followerCount)); avisar(d.following ? 'A seguir esta loja.' : 'Deixou de seguir.', 'ok'); }
    catch (e) { setSeg(antes[0]); setN(antes[1]); avisar(e?.networkError ? 'Sem ligação — tente novamente quando a internet voltar.' : e?.message || 'Não foi possível concluir.', e?.networkError ? 'warn' : 'err'); }
    ocupado.current = false;
  }
  async function sugerir() {
    const url = typeof location !== 'undefined' ? location.href : '';
    try { if (navigator.share) { await navigator.share({ title: b.name, url }); return; } await navigator.clipboard.writeText(url); avisar('Ligação copiada.', 'ok'); }
    catch (e) { if (e?.name !== 'AbortError') avisar('Não foi possível partilhar.', 'warn'); }
  }
  const irAba = (t) => { setAba(t); setVistas((v) => ({ ...v, [t]: true })); };
  const verProdutos = () => { irAba('produtos'); abas.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  const Aba = ({ t, ic, l }) => <button type="button" role="tab" aria-selected={aba === t} className={`mf-tab${aba === t ? ' active' : ''}`} id={`bzt-tab-${t}`} onClick={() => irAba(t)}><Icone n={ic} s={15} w={2} /> {l}</button>;

  return (
    <>
      <input ref={ficheiro} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={enviarFoto} />
      {menuF && <MenuFoto tipo={menuF === 'capa' ? 'capa' : 'avatar'} aoVer={(menuF === 'capa' ? capa : logo) ? () => setVista(cld(menuF === 'capa' ? capa : logo, 1600)) : null} aoTrocar={dono ? trocar : null} fechar={() => setMenuF('')} />}
      {vista && <Visor imagens={[vista]} nome={b.name} fechar={() => setVista('')} />}
      <section className="bzm-card">
        <div className={`bzm-cover${capa ? ' has-img' : ''}`} {...abrir('capa', capa)} style={capa ? { backgroundImage: `url('${cld(capa, 1200).replace(/'/g, '%27')}'),linear-gradient(135deg,var(--b-700,#0a7d36),var(--b-500))`, cursor: 'pointer' } : undefined}>
          {dono && <button type="button" className="bzm-cover-btn" aria-label="Alterar capa" onClick={(e) => { e.stopPropagation(); setMenuF('capa'); }}><Icone n="camera" s={14} w={2} /><span>Capa</span></button>}
        </div>
        <div className="bzm-body">
          <div className="bzm-avatar" {...abrir('logo', logo)}><AvatarLoja nome={b.name || ''} size={120} foto={logo} />{s.verifiedSeller && <span className="bzm-av-vf" title="Loja verificada" aria-label="Loja verificada"><Icone n="check" s={10} w={3} /></span>}</div>
          <h1 className="bzm-name"><span>{b.name}</span><SeloSoko id={b.seller?.id || b.sellerId} />{s.verifiedSeller && <span className="bzm-vf" title="Loja verificada"><Icone n="check" s={10} w={3} /></span>}{s.isPremium && <span className="bzm-prem" title="Loja Premium"><Icone n="star" s={13} w={2} /></span>}</h1>
          <div className="bzm-sub">{(est && est.k !== 'PESSOA' ? est.t : b.category) || ''}{b.location ? ` · ${shortLocation(b.location)}` : ''}</div>
          <div className="bzm-badges">
            {oferta === 'produtos' && <span className={`medal-chip medal-${tier}`}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="8" r="7" /><path d="M8.21 13.89 7 23l5-3 5 3-1.21-9.12" /></svg> {rotulo}</span>}
            <Polegares vendedorId={vendId} positivos={s.thumbsUp} negativos={s.thumbsDown} />
          </div>
          <div className="bzm-stats">
            <button type="button" className="bzm-stat" onClick={() => setLista('reviews')}><b>{s.ratingCount ? Number(s.rating).toFixed(1) : 'Novo'}</b><span>Avaliações</span></button>
            <button type="button" className="bzm-stat" onClick={() => setLista('followers')}><b>{n}</b><span>Seguidores</span></button>
            {oferta === 'servicos' ? <button type="button" className="bzm-stat" onClick={() => irAba('servicos')}><b>{servicos ? servicos.length : '…'}</b><span>Serviços</span></button>
              : (oferta === 'produtos' || nProd > 0) && <button type="button" className="bzm-stat" onClick={verProdutos}><b>{nProd}</b><span>Produtos</span></button>}
          </div>
          <div className="bzm-main">
            {dono ? (<>
              <Link className="btn btn-primary bzm-cta" href="/meu-bazar"><Icone n="settings" s={15} w={2} /><span>Editar Bazar</span></Link>
              <Link className="btn btn-ghost bzm-cta" href="/meu-feed"><Icone n="grid" s={15} w={2} /><span>O meu feed</span></Link>
            </>) : logado ? (<>
              <button type="button" className={`btn btn-primary bzm-cta${seg ? ' is-on' : ''}`} aria-pressed={seg} onClick={alternar}>
                <svg className="ico-inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><line x1="19" y1="8" x2="19" y2="14" /><line x1="22" y1="11" x2="16" y2="11" /></svg>
                <span>{seg ? 'A seguir' : 'Seguir'}</span>
              </button>
              {vendId && <Link className="btn btn-ghost bzm-cta" href={`/conversas/com/${vendId}`}><Icone n="chat" s={15} w={1.8} /><span>Mensagem</span></Link>}
            </>) : pronto && <Link className="btn btn-primary bzm-cta" href={entrar}><Icone n="user" s={15} w={2} /><span>Seguir</span></Link>}
          </div>
          <div className="bzm-acts">
            {vendId && <Link className="btn-reset" href={`/pessoa/${vendId}`}><Icone n="user" s={14} w={1.8} /><span>Perfil pessoal</span></Link>}
            <button type="button" className="bzm-act-more" onClick={sugerir}><Icone n="send" s={14} w={1.8} /><span>Sugerir</span></button>
            <ContactoWhatsapp bazarId={b.id} telefone={b.phone} donoId={vendId} premium={!!s.isPremium} />
            {!dono && logado && vendId && <AccoesUtilizador userId={vendId} variante="bzm" bloqueado={!!b.isBlocked} />}
          </div>
        </div>
      </section>
      <div className="bzm-pad">
        {oferta === 'produtos' && <CompletudeLoja bazar={b} />}
        {b.promoTitle && <div className="card reveal" style={{ marginBottom: 22, background: b.promoColor || 'var(--ac-0-184-55)', border: 'none', color: '#fff', padding: '18px 20px' }}><div style={{ fontWeight: 700, fontSize: 15 }}>{b.promoTitle}</div>{b.promoSubtitle && <div style={{ fontSize: 13, opacity: 0.9, marginTop: 2 }}>{b.promoSubtitle}</div>}</div>}
        <div className="mf-tabs bzm-tabs" role="tablist" ref={abas}>
          {oferta === 'servicos' && <Aba t="servicos" ic="tools" l="Serviços" />}{oferta === 'produtos' && <Aba t="produtos" ic="box" l="Produtos" />}<Aba t="anuncios" ic="megaphone" l="Posts" /><Aba t="reels" ic="video" l="Reels" />{oferta !== 'produtos' && nProd > 0 && <Aba t="produtos" ic="box" l="Produtos" />}<Aba t="sobre" ic="helpCircle" l="Sobre" />
        </div>
        <div id="bzt-produtos" hidden={aba !== 'produtos'}>{children}</div>
        {oferta === 'servicos' && <div id="bzt-servicos" hidden={aba !== 'servicos'}><PainelServicos lista={servicos} dono={dono} /></div>}
      {folha === 'denuncia' && <FolhaDenuncia tipo="BAZAR" id={b.id} fechar={() => setFolha('')} />}
      {folha === 'bloquear' && <FolhaBloquear userId={vendId} fechar={() => setFolha('')} feito={() => router.push('/lojas')} />}
        <div id="bzt-anuncios" hidden={aba !== 'anuncios'} style={aba === 'anuncios' ? { display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 560, margin: '0 auto' } : undefined}>{vistas.anuncios && <PainelPosts bazar={b} />}</div>
        <div id="bzt-reels" className="ig-grid" hidden={aba !== 'reels'}>{vistas.reels && <PainelReels bazar={b} />}</div>
        <div id="bzt-sobre" hidden={aba !== 'sobre'} style={aba === 'sobre' ? { display: 'flex', flexDirection: 'column' } : undefined}>{vistas.sobre && <PainelSobre b={b} />}</div>
        <div className="bzm-intro"><div className="bzm-intro-h"><h3>Intro</h3>{dono && <Link href="/meu-bazar">Editar</Link>}</div>
          <div className="bzm-intro-row"><Icone n="store" s={16} w={1.8} /><span>{!est ? <>Vendedor em <b>{b.name}</b></> : quem ? <><b>{s.name}</b> fala por <b>{b.name}</b></> : <><b>{b.name}</b> · {est.t}</>}</span></div></div>
      </div>
      {lista === 'followers' && <ListaPessoas url={`/bazars/${nome}/followers`} titulo="Seguidores" vazio="Ainda sem seguidores. Seja o primeiro a seguir." fechar={() => setLista('')} />}
      {lista === 'reviews' && <Avaliacoes chave={b.slug || b.id} fechar={() => setLista('')} />}
    </>
  );
}
