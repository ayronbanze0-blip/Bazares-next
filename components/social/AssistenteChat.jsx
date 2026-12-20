'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import Icone from '@/components/Icone';
import Folha from '@/components/financeiro/Folha';
import { pedePremium } from '@/components/forms/FerramentasPremium';
import { perguntar } from '@/lib/camadas';

const enc = encodeURIComponent;
const Aviso = ({ erro }) => (erro ? <p className="alert a-err" role="alert">{erro.msg} {erro.premium && <Link href="/premium">Ver o Premium</Link>}</p> : null);

// Sugestão de resposta com IA (POST /chat/:id/suggest-reply): preenche a caixa de texto, nunca envia sozinha.
export function SugerirResposta({ chatId, aoSugerir, desactivado }) {
  const [ocupado, setOcupado] = useState(false), [erro, setErro] = useState(null);
  async function pedir() {
    if (ocupado || !chatId) return;
    setOcupado(true); setErro(null);
    try { const s = (await request('POST', `/chat/${enc(chatId)}/suggest-reply`, { body: {} }))?.data?.suggestion; if (s) aoSugerir(String(s)); }
    catch (e) { setErro({ msg: e?.message || 'Não foi possível sugerir uma resposta.', premium: pedePremium(e) }); }
    setOcupado(false);
  }
  return (
    <>
      <button type="button" className="btn btn-outline" style={{ flex: 'none' }} onClick={pedir} disabled={ocupado || desactivado} aria-label="Sugerir resposta com IA" title="Sugerir resposta com IA"><Icone n="sparkle" s={18} w={2} /></button>
      {erro && <Folha titulo="Sugestão de resposta" fechar={() => setErro(null)}><Aviso erro={erro} /></Folha>}
    </>
  );
}

// Respostas rápidas (Premium): GET/POST/DELETE /premium/quick-replies.
export function RespostasRapidas({ aoUsar }) {
  const [aberto, setAberto] = useState(false), [lista, setLista] = useState(null), [novo, setNovo] = useState(false), [rot, setRot] = useState(''), [tx, setTx] = useState(''), [erro, setErro] = useState(null), [ocupado, setOcupado] = useState(false);
  const carregar = useCallback(async () => {
    try { setLista((await request('GET', '/premium/quick-replies'))?.data?.replies || []); setErro(null); }
    catch (e) { setLista([]); setErro({ msg: e?.message || 'Não foi possível carregar.', premium: pedePremium(e) }); }
  }, []);
  useEffect(() => { if (aberto) { setLista(null); carregar(); } }, [aberto, carregar]);
  async function guardar(ev) {
    ev.preventDefault();
    if (ocupado) return;
    if (!rot.trim() || !tx.trim()) return setErro({ msg: 'Preencha o título e o texto.' });
    setOcupado(true); setErro(null);
    try { await request('POST', '/premium/quick-replies', { body: { label: rot.trim(), text: tx.trim() } }); setRot(''); setTx(''); setNovo(false); await carregar(); }
    catch (e) { setErro({ msg: e?.message || 'Não foi possível guardar.', premium: pedePremium(e) }); }
    setOcupado(false);
  }
  async function remover(r) {
    if (!await perguntar(`Remover a resposta "${r.label}"?`)) return;
    try { await request('DELETE', `/premium/quick-replies/${enc(r.id)}`); await carregar(); } catch (e) { setErro({ msg: e?.message || 'Não foi possível remover.' }); }
  }
  return (
    <>
      <button type="button" className="btn btn-outline" style={{ flex: 'none' }} onClick={() => setAberto(true)} aria-label="Respostas rápidas" title="Respostas rápidas"><Icone n="star" s={18} w={2} /></button>
      {aberto && (
        <Folha titulo="Respostas rápidas" fechar={() => { setAberto(false); setNovo(false); setErro(null); }}>
          <Aviso erro={erro} />
          {lista === null ? <p className="u-caption" aria-busy="true">A carregar…</p> : !novo && (
            !lista.length ? <p className="u-caption" style={{ textAlign: 'center' }}>Ainda não tem respostas rápidas.</p> : (
              <div style={{ display: 'grid', gap: 6 }}>
                {lista.map((r) => (
                  <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button type="button" className="btn btn-ghost" style={{ flex: 1, minWidth: 0, textAlign: 'left', display: 'block' }} onClick={() => { aoUsar(r.text); setAberto(false); }}>
                      <b style={{ display: 'block' }}>{r.label}</b><span className="u-caption" style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.text}</span>
                    </button>
                    <button type="button" className="btn btn-outline" onClick={() => remover(r)} aria-label={`Remover ${r.label}`}><Icone n="close" s={14} w={2} /></button>
                  </div>
                ))}
              </div>
            )
          )}
          {novo ? (
            <form onSubmit={guardar} style={{ marginTop: 10 }}>
              <div className="fg"><label htmlFor="qr-rot">Título (curto)</label><input id="qr-rot" maxLength={40} value={rot} onChange={(e) => setRot(e.target.value)} placeholder="Ex.: Prazo de entrega" /></div>
              <div className="fg"><label htmlFor="qr-tx">Texto ({tx.length}/500)</label><textarea id="qr-tx" rows={4} maxLength={500} value={tx} onChange={(e) => setTx(e.target.value)} placeholder="Ex.: Entregamos em 2 a 4 dias úteis dentro de Maputo." /></div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={ocupado}>{ocupado ? 'A guardar…' : 'Guardar'}</button>
              <button type="button" className="btn btn-outline" style={{ width: '100%', marginTop: 8 }} onClick={() => setNovo(false)}>Voltar</button>
            </form>
          ) : <button type="button" className="btn btn-outline" style={{ width: '100%', marginTop: 10 }} onClick={() => setNovo(true)}>Nova resposta rápida</button>}
        </Folha>
      )}
    </>
  );
}
