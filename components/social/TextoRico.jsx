'use client';
import { Fragment, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { avisar } from '@/lib/avisos';
import Camada from '@/components/ui/Camada';
import { ChatAvatar } from './chat-ui';

// Texto com @menção e #hashtag clicáveis (escWithMentions). A menção abre a loja da pessoa ou, se não tiver, um cartão de perfil
// (openMentionProfile).
// Sem lookbehind: o Safari antes do 16.4 não o entende e o pacote inteiro falharia.
const MARCA = /(^|\s)(@[a-z0-9_.]{2,30}|#[a-z0-9_À-ÿ]{2,40})/gi;
// Devolve [texto, marca, texto, marca, …, texto]: os índices ímpares são clicáveis.
function partir(t) {
  const r = []; let fim = 0;
  for (const m of t.matchAll(MARCA)) { const i = m.index + m[1].length; r.push(t.slice(fim, i), m[2]); fim = i + m[2].length; }
  r.push(t.slice(fim));
  return r;
}

// Uma publicação com «/vagas?abrir=ID» ou «/eventos?abrir=ID» mostra um botão em vez do caminho.
const SOKO = /(^|\s)\/(vagas|eventos)\?abrir=([A-Za-z0-9_-]+)/;
const ACCAO = { vagas: ['/vagas', 'Candidatar-me'], eventos: ['/eventos', 'Comprar bilhete'] };

export default function TextoRico({ texto: bruto }) {
  const soko = String(bruto || '').match(SOKO);
  const texto = soko ? String(bruto).replace(SOKO, '$1').trim() : bruto;
  const router = useRouter();
  const [perfil, setPerfil] = useState(null);
  async function abrirPerfil(nome) {
    try {
      const u = (await request('GET', `/users/username/${encodeURIComponent(nome)}`))?.data?.user;
      if (!u) throw new Error('não encontrado');
      if (u.bazar?.id) return router.push(`/loja/${u.bazar.slug || u.bazar.id}`);
      setPerfil({ ...u, username: nome });
    } catch { avisar(`@${nome}`, 'info'); }
  }
  const tocarEm = (e, p) => { e.stopPropagation(); if (p[0] === '@') abrirPerfil(p.slice(1)); else router.push(`/hashtag/${encodeURIComponent(p.slice(1))}`); };
  return (
    <>
      {partir(String(texto || '')).map((p, i) => (i % 2
        ? <span key={i} role="link" tabIndex={0} className={p[0] === '@' ? 'mn-highlight' : 'mn-hashtag'} onClick={(e) => tocarEm(e, p)} onKeyDown={(e) => { if (e.key === 'Enter') tocarEm(e, p); }}>{p}</span>
        : <Fragment key={i}>{p}</Fragment>))}
      {perfil && (
        <span onClick={(e) => e.stopPropagation()}>
          <Camada titulo="Perfil" fechar={() => setPerfil(null)}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '10px 0 4px' }}>
              <ChatAvatar nome={perfil.name || perfil.username} size={64} foto={perfil.avatarUrl} />
              <div style={{ fontWeight: 800, fontSize: 15 }}>{perfil.name || `@${perfil.username}`}</div>
              <div style={{ fontSize: 13, color: 'var(--t4)' }}>@{perfil.username}</div>
            </div>
          </Camada>
        </span>
      )}
      {soko && <Link className="btn btn-primary btn-block" href={{ pathname: ACCAO[soko[2]][0], query: { abrir: soko[3] } }} onClick={(e) => e.stopPropagation()} style={{ marginTop: 8 }}>{ACCAO[soko[2]][1]}</Link>}
    </>
  );
}

// Legenda do cartão: as #hashtags que FECHAM o texto saem para uma linha de chips (máx. 4 + "+N") — bzCaptionTags do vanilla.
export function separarHashtags(texto) {
  const m = /(?:^|\s)((?:#[a-z0-9_À-ÿ]{2,40}\s*)+)$/i.exec(String(texto || ''));
  if (!m) return { corpo: String(texto || ''), tags: [] };
  return { corpo: texto.slice(0, m.index).trimEnd(), tags: m[1].trim().split(/\s+/) };
}
export function ChipsHashtags({ tags }) {
  const router = useRouter();
  const [todas, setTodas] = useState(false);
  if (!tags.length) return null;
  return (
    <div className="cap-tags">
      {(todas ? tags : tags.slice(0, 4)).map((t, i) => <button key={t + i} type="button" className="cap-tag" onClick={(e) => { e.stopPropagation(); router.push(`/hashtag/${encodeURIComponent(t.slice(1))}`); }}>{t}</button>)}
      {!todas && tags.length > 4 && <button type="button" className="cap-tag cap-tag--more" onClick={(e) => { e.stopPropagation(); setTodas(true); }}>+{tags.length - 4}</button>}
    </div>
  );
}
