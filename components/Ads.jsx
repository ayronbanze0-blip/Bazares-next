'use client';
import ProblemaPagamento from '@/components/ProblemaPagamento';
import { useHistorico } from '@/lib/historico';
import PublicarComo from '@/components/business/PublicarComo';
import Ajuda from '@/components/ecossistema/Ajuda';
import Estatisticas from '@/components/ui/Estatisticas';
import { useContext } from 'react';
import { ConsultaFolha } from '@/lib/consulta-folha';
import { useEffect, useRef, useState } from 'react';
import { comprimir } from '@/lib/imagem';
import { avisar } from '@/lib/avisos';
import { BOTOES, lerBotao, comBotao } from '@/lib/botao-anuncio';
import Cartaz from '@/components/criacao/Cartaz';
import EditorVideo from '@/components/criacao/EditorVideo';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { perguntar } from '@/lib/camadas';
import { origemPublica } from '@/lib/partilhar';
import { useMeuBazar } from '@/lib/meu-bazar';
import Icone from '@/components/Icone';
import { baixarCsv } from '@/lib/csv';
import { EstimativaAnuncio, CompararCampanhas } from '@/components/ecossistema/Simuladores';
import { CartaoAnuncio } from '@/components/AnuncioPatrocinado';
import { Estado, Campo, Mensagem, useDados, useAccao, usePagamento } from '@/components/servicos/Base';
import { Tela, Pilulas, Titulo, Chips, Cabeca } from '@/components/mk/Pecas';

const DIAS = [1, 3, 7, 15, 30];
const VAZIO = { title: '', text: '', link: '', zone: '', botao: '' };
const CIDADES = ['Maputo', 'Matola', 'Xai-Xai', 'Inhambane', 'Beira', 'Chimoio', 'Tete', 'Quelimane', 'Nampula', 'Pemba', 'Lichinga'];
const FOTOS = ['image/jpeg', 'image/png', 'image/webp'], VIDEOS = ['video/mp4', 'video/webm', 'video/quicktime'];
const estado = (c) => (c.status === 'PENDENTE' ? ['Em análise', 'aviso'] : c.status === 'REJEITADA' ? ['Rejeitado · reembolsado', 'mau'] : c.status === 'CANCELADA' ? ['Cancelado · reembolsado', 'neutro'] : c.status === 'TERMINADA' ? ['Terminado', 'neutro'] : c.status === 'PAUSADA' ? ['Pausada', 'aviso'] : new Date(c.endsAt) < new Date() ? ['Terminado', 'neutro'] : ['No ar', 'bom']);

export default function Ads() {
  const consulta = useContext(ConsultaFolha);
  const { d, erro, carregar } = useDados('/ads');
  const { ocupado, msg, correr, limpar } = useAccao(carregar);
  const [pagar, folha] = usePagamento();
  const loja = useMeuBazar();
  const [aba, setAba] = useState('meus');
  const [f, setF, barraF, baseF] = useHistorico(VAZIO);
  const [days, setDays] = useState(3), [como, setComo] = useState('pessoa');
  const [modo, setModo] = useState('DIA'), [budget, setBudget] = useState(''), [diario, setDiario] = useState(''), [limiteMes, setLimiteMes] = useState(null);
  // media: { foto: File, url } ou { jobId, url }
  const [media, setMedia] = useState(null), [ficheiroVideo, setFicheiroVideo] = useState(null);
  const ficheiro = useRef(null);
  const [desenhar, setDesenhar] = useState(false);
  useEffect(() => () => { if (media?.url?.startsWith('blob:')) URL.revokeObjectURL(media.url); }, [media]);
  const escolher = (e) => {
    const x = e.target.files?.[0]; e.target.value = '';
    if (!x) return;
    if (VIDEOS.includes(x.type)) return x.size > 100 * 1024 * 1024 ? avisar('O vídeo tem mais de 100 MB.') : setFicheiroVideo(x);
    if (!FOTOS.includes(x.type)) return avisar('Escolha uma foto (JPG, PNG, WEBP) ou um vídeo (MP4, MOV, WEBM).');
    setMedia({ foto: x, url: URL.createObjectURL(x) });
  };
  // Com media vai sempre em multipart: um servidor por actualizar recusa o pedido em vez de cobrar um anúncio sem a foto ou o vídeo.
  const corpo = async (pedidoId) => {
    const { botao, ...resto } = f;
    const campos = { ...resto, link: comBotao(f.link, botao), days, pedidoId, publishAs: como, billing: modo, preco: unidade, ...(modo !== 'DIA' && { budget, dailyBudget: diario }) };
    if (!media) return campos;
    const fd = new FormData();
    Object.entries(campos).forEach(([k, v]) => fd.append(k, v));
    if (media.jobId) fd.append('videoJobId', media.jobId);
    else fd.append('image', await comprimir(media.foto).catch(() => media.foto), media.foto.name);
    return fd;
  };
  const muda = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }));
  const porDia = d?.pricePerDay || 0;
  const unidade = { DIA: porDia, CPC: d?.pricePerClick || 0, CPM: d?.pricePerThousand || 0 }[modo];
  const total = modo !== 'DIA' ? Number(budget) || 0 : days === 3 && d?.freeAds > 0 ? 0 : days * porDia;
  const linkLoja = loja?.slug ? `${origemPublica()}/loja/${loja.slug}` : '';

  // Vindo do painel («Anunciar»): o formulário chega preenchido e a pessoa confirma antes de pagar.
  useEffect(() => {
    const q = new URLSearchParams(consulta ?? location.search), caminho = q.get('para') || '';
    if (q.get('titulo')) setAba('criar');
    if (q.get('titulo')) setF((v) => ({ ...v, title: q.get('titulo').slice(0, 60), link: caminho.startsWith('/') ? `${origemPublica()}${caminho}` : v.link }));
  }, []);
  const criar = (e) => {
    e.preventDefault(); limpar();
    pagar({
      titulo: 'Anúncio no feed e Explorar', detalhe: `${days} ${days === 1 ? 'dia' : 'dias'}: ${f.title}`, preco: total,
      nota: modo === 'DIA' ? 'O anúncio é analisado antes de ir para o ar. Se for rejeitado, o dinheiro volta à carteira.' : `Paga o orçamento agora e gasta-se ${mt(unidade)} por ${modo === 'CPC' ? 'clique' : 'mil visualizações'}. O que não for gasto volta à carteira.`,
      enviar: async (pedidoId) => request('POST', '/ads', { body: await corpo(pedidoId), timeout: 90000, tries: 1 }),
      sucesso: 'Anúncio enviado para análise. Acompanhe em "Minhas campanhas".', depois: () => { setF(VAZIO); setMedia(null); setBudget(''); setDiario(''); setAba('meus'); carregar(); },
    });
  };
  const rever = async (c, approve) => {
    if (await perguntar(approve ? `Aprovar "${c.title}"?` : `Rejeitar "${c.title}" e reembolsar ${mt(c.paid)}?`, { perigo: !approve })) correr(() => request('POST', `/ads/${c.id}/review`, { body: { approve } }), approve ? 'Aprovado.' : 'Rejeitado e reembolsado.');
  };
  const pendentes = d?.pending || [], meus = d?.mine || [];
  const recibo = async (c) => {
    try {
      const r = (await request('GET', `/ads/${c.id}/receipt`)).data.recibo;
      baixarCsv(`recibo-${r.numero}.csv`, [['Recibo', r.numero], ['Emitido em', String(r.emitidoEm).slice(0, 10)], ['Anunciante', r.anunciante], ['Campanha', r.campanha], ['Modelo', { DIA: 'Por dia', CPC: 'Por clique', CPM: 'Por mil visualizações' }[r.modelo]], ['Visualizações', r.visualizacoes], ['Cliques', r.cliques], ['Cobrado (MT)', r.cobrado], ['Devolvido (MT)', r.devolvido], ['Total (MT)', r.total]]);
    } catch (e) { avisar(e?.message || 'Não foi possível obter o recibo.'); }
  };

  const [filtro, setFiltro] = useState('');
  const [todas, setTodas] = useState(false);
  const grupo = (c) => ({ 'No ar': 'ativas', Terminado: 'fim', Pausada: 'ativas', 'Rejeitado · reembolsado': 'rejeitadas', 'Cancelado · reembolsado': 'rejeitadas' }[estado(c)[0]] || 'analise');
  const [q, setQ] = useState('');
  const filtrados = meus.filter((c) => (!filtro || grupo(c) === filtro) && String(c.title || '').toLowerCase().includes(q.trim().toLowerCase()));
  const somaDe = (k) => meus.reduce((s, c) => s + Number(c[k] || 0), 0);
  const vistas = somaDe('views'), toques = somaDe('clicks'), gasto = meus.filter((c) => !['REJEITADA', 'CANCELADA'].includes(c.status)).reduce((s, c) => s + Number(c.paid || 0), 0);
  const curto = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace('.0', '')}K` : n || 0);
  return (
    <Tela>
      <Pilulas itens={[['i', 'Início', '/business'], ['p', 'Painel', '/ecossistema/painel'], ['ads', 'Ads'], ['s', 'Sokofy', '/business']]} valor="ads" mudar={() => { setAba('meus'); limpar(); }} />
      <Titulo icone="pulse" titulo="Sokofy Ads" frase="Crie campanhas e alcance mais pessoas." />
      <Ajuda modulo="ads" />
      {aba === 'meus'
        ? <button type="button" className="mk-btn" onClick={() => { setAba('criar'); limpar(); }}><Icone n="plus" s={17} w={2.4} /> Nova campanha</button>
        : <button type="button" className="mk-btn mk-btn--cinza" onClick={() => { setAba('meus'); limpar(); }}><Icone n="chevronLeft" s={17} w={2.4} /> Minhas campanhas</button>}
      {pendentes.length > 0 && <button type="button" className="mk-btn mk-btn--suave" onClick={() => setAba('rever')}>Aprovar anúncios ({pendentes.length})</button>}
      <Mensagem m={msg} />
      <Estado d={d} erro={erro} tentar={carregar} />

      {d && aba === 'criar' && (
        <form onSubmit={criar}>{barraF}
          <div className="sv-card">
            <PublicarComo valor={como} mudar={setComo} para="publicidade" />
            <Campo rotulo="Título" required maxLength={80} value={f.title} onChange={muda('title')} placeholder="Ex.: Sapatos com 20% de desconto" />
            <Campo rotulo="Texto" como="textarea" rows={2} required maxLength={200} value={f.text} onChange={muda('text')} placeholder="Diga em poucas palavras o que oferece." />
            <Campo rotulo="Para onde vai quem tocar" type="url" required pattern="https://.*" value={f.link} onChange={muda('link')} placeholder="https://" />
            {linkLoja.startsWith('https://') && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setF((v) => ({ ...v, link: linkLoja }))}><Icone n="store" s={15} w={2} /> Usar a minha loja</button>}
            <small className="sv-meta">Texto do botão</small>
            <div className="sv-chips">{[['', 'Automático'], ...BOTOES].map(([k, t]) => <button key={k} type="button" aria-pressed={f.botao === k} disabled={!!k && f.link.includes('#')} onClick={() => setF((v) => ({ ...v, botao: k }))}>{t}</button>)}</div>
            {f.link.includes('#') && <small className="sv-meta">Este link tem "#", por isso o botão fica automático.</small>}
            <input ref={ficheiro} type="file" accept={[...FOTOS, ...VIDEOS].join(',')} onChange={escolher} hidden />
            <button type="button" className="btn btn-ghost btn-block" onClick={() => ficheiro.current?.click()}><Icone n="image" s={17} w={2} /> {media ? 'Trocar foto ou vídeo' : 'Juntar foto ou vídeo'}</button>
            <button type="button" className="btn btn-ghost btn-block" onClick={() => setDesenhar(true)}><Icone n="sparkle" s={17} w={2} /> Desenhar a imagem do anúncio</button>
            {media && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMedia(null)}>Retirar {media.jobId ? 'o vídeo' : 'a foto'}</button>}
          </div>
          <div className="sv-card">
          <Campo rotulo="Quem vê o anúncio" como="select" value={f.zone} onChange={muda('zone')}>
            <option value="">Todo o país</option>{CIDADES.map((c) => <option key={c} value={c}>Só {c}</option>)}
          </Campo>
            {(d.pricePerClick > 0 || d.pricePerThousand > 0) && <Campo rotulo="Como paga" como="select" value={modo} onChange={(e) => setModo(e.target.value)}>
              <option value="DIA">Por dia · {mt(porDia)}</option>
              {d.pricePerClick > 0 && <option value="CPC">Por clique · {mt(d.pricePerClick)}</option>}
              {d.pricePerThousand > 0 && <option value="CPM">Por mil visualizações · {mt(d.pricePerThousand)}</option>}
            </Campo>}
            {modo !== 'DIA' && <>
              <Campo rotulo="Orçamento total (MT)" type="number" inputMode="decimal" min="50" max="100000" required value={budget} onChange={(e) => setBudget(e.target.value)} />
              <Campo rotulo="Máximo por dia (MT, opcional)" type="number" inputMode="decimal" min="0" value={diario} onChange={(e) => setDiario(e.target.value)} />
            </>}
            <h2>{modo === 'DIA' ? 'Durante quantos dias?' : 'No máximo durante quantos dias?'}</h2>
            <div className="sv-chips">{DIAS.map((n) => <button key={n} type="button" aria-pressed={days === n} onClick={() => setDays(n)}>{n} {n === 1 ? 'dia' : 'dias'}</button>)}</div>
            {modo === 'DIA' && <EstimativaAnuncio campanhas={meus} total={total} />}
          </div>
          <div className="sv-card">
            <small className="sv-meta">Assim vai aparecer</small>
            <CartaoAnuncio ad={{ title: f.title || 'O seu título', text: f.text || 'O seu texto aparece aqui.', imageUrl: media?.url || '', link: f.link, botao: f.botao }} />
          </div>
          <button className="mk-btn">Continuar · {mt(total)}</button>
        </form>
      )}

      {d && aba === 'meus' && <>
        <Cabeca titulo="Minhas campanhas" onClick={() => { setFiltro(''); setTodas(true); }} />
        {meus.length > 0 && <>
          <Estatisticas itens={[['Visualizações', curto(vistas)], ['Cliques', curto(toques)], ['CTR', vistas ? `${(toques / vistas * 100).toFixed(1)}%` : '—'], ['Investido', mt(gasto)], ['Custo por clique', toques ? mt(gasto / toques) : '—'], ['Custo por mil vistas', vistas ? mt(gasto / vistas * 1000) : '—']]} />
          <input type="search" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar campanha" aria-label="Pesquisar campanha" style={{ width: '100%', marginBottom: 8 }} />
          <select className="input" value="" aria-label="Repetir uma campanha" style={{ width: '100%', marginBottom: 8 }} onChange={(e) => { const c = meus.find((x) => String(x.id) === e.target.value); if (!c) return; const b = lerBotao(c.link); setF({ ...VAZIO, title: c.title || '', text: c.text || '', link: b.url, botao: b.escolha }); setMedia(null); setAba('criar'); }}>
            <option value="">Repetir uma campanha anterior…</option>{meus.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </>}
        {meus.length > 0 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => baixarCsv('campanhas.csv', [['Campanha', 'Estado', 'Fim', 'Investido (MT)', 'Visualizações', 'Cliques', 'CTR %'], ...meus.map((c) => [c.title, estado(c)[0], String(c.endsAt).slice(0, 10), c.paid, c.views || 0, c.clicks || 0, c.views ? (c.clicks / c.views * 100).toFixed(1) : ''])])}>Exportar relatório (CSV)</button>}
        <CompararCampanhas campanhas={meus} />
        {d.account && <form className="mk-caixa" onSubmit={(e) => { e.preventDefault(); correr(() => request('PUT', '/ads/account', { body: { monthlyLimit: limiteMes } }), 'Limite guardado.'); }}>
          <b>Conta de anunciante</b>
          <span className="mk-sub">Este mês: {mt(d.account.usedThisMonth)}{d.account.monthlyLimit != null ? ` de ${mt(d.account.monthlyLimit)}` : ' · sem limite'}</span>
          <Campo rotulo="Limite mensal em MT (vazio = sem limite)" type="number" inputMode="decimal" min="1" value={limiteMes ?? d.account.monthlyLimit ?? ''} onChange={(e) => setLimiteMes(e.target.value)} />
          <button className="mk-btn mk-btn--cinza mk-mini" disabled={ocupado}>Guardar limite</button>
        </form>}
        <Chips rotulo="Estado da campanha" opcoes={[['', 'Todas'], ['ativas', 'Ativas'], ['analise', 'Em análise'], ['fim', 'Finalizadas'], ['rejeitadas', 'Sem efeito']]} valor={filtro} mudar={setFiltro} />
        {!filtrados.length && <p className="mk-vazio">{'Ainda não há campanhas aqui.'}</p>}
        {(todas ? filtrados : filtrados.slice(0, 3)).map((c) => {
          const [t, tom] = estado(c), fim = new Date(c.endsAt), dias = Math.ceil((fim - new Date()) / 86400000);
          const nome = { 'No ar': 'Ativa', Terminado: 'Finalizada' }[t] || t;
          return (
            <article key={c.id} className="mk-caixa">
              <div className="mk-fila"><div className="mk-cresce"><b>{c.title}</b></div><span className={`mk-estado${tom === 'bom' ? ' mk-estado--bom' : tom === 'mau' ? ' mk-estado--mau' : ''}`}>{nome}</span></div>
              <span className="mk-sub">{curto(c.views)} visualizações • {curto(c.clicks)} cliques • {c.billing && c.billing !== 'DIA' && c.status !== 'TERMINADA' ? `gasto ${mt(c.spent)} de ${mt(c.paid)}` : mt(c.paid)}</span>
              {c.invalidClicks > 0 && <span className="mk-sub">{c.invalidClicks} cliques ignorados (repetidos, robôs ou seus)</span>}
              <div className="mk-fila"><span className="mk-sub mk-cresce">{t === 'Terminado' ? `Concluída em: ${fim.toLocaleDateString('pt-MZ')}` : t === 'No ar' ? `Expira em: ${dias} ${dias === 1 ? 'dia' : 'dias'}` : ''}</span><span className="mk-delta">CTR {c.views ? ((c.clicks / c.views) * 100).toFixed(1) : '0.0'}%</span></div>
              {c.status === 'PENDENTE' && <button type="button" className="mk-btn mk-btn--cinza mk-mini" disabled={ocupado} onClick={async () => { if (await perguntar(`Cancelar "${c.title}" e receber ${mt(c.paid)} de volta?`, { perigo: true })) correr(() => request('POST', `/ads/${c.id}/cancel`, { body: {} }), 'Campanha cancelada e valor devolvido.'); }}>Cancelar e reaver o valor</button>}
              <button type="button" className="mk-btn mk-btn--cinza mk-mini" onClick={() => recibo(c)}>Recibo</button>
              {(c.billing === 'DIA' ? c.paid : c.spent) > 0 && !['PENDENTE', 'REJEITADA'].includes(c.status) && <ProblemaPagamento tipo="AD" id={c.id} titulo={c.title} />}
              {c.billing && c.billing !== 'DIA' && ['APROVADA', 'PAUSADA'].includes(c.status) && <button type="button" className="mk-btn mk-btn--cinza mk-mini" disabled={ocupado} onClick={async () => { if (await perguntar(`Encerrar "${c.title}" e receber o que não foi gasto?`, { perigo: true })) correr(() => request('POST', `/ads/${c.id}/stop`, { body: {} }), (r) => `Campanha encerrada. Voltaram ${mt(r?.data?.devolvido || 0)}.`); }}>Encerrar e receber o resto</button>}
              {(t === 'No ar' || t === 'Pausada') && <button type="button" className="mk-btn mk-btn--cinza mk-mini" disabled={ocupado} onClick={() => correr(() => request('POST', `/ads/${c.id}/pause`, { body: { paused: t === 'No ar' } }), t === 'No ar' ? 'Campanha pausada.' : 'Campanha retomada.')}>{t === 'No ar' ? 'Pausar' : 'Retomar'}</button>}
            </article>
          );
        })}
      </>}

      {d && aba === 'rever' && pendentes.map((c) => (
        <article key={c.id} className="sv-card">
          <CartaoAnuncio ad={c} link={c.link} />
          <small className="sv-meta">{lerBotao(c.link).url}</small>
          <div className="sv-botoes">
            <button type="button" className="btn btn-primary" disabled={ocupado} onClick={() => rever(c, true)}>Aprovar</button>
            <button type="button" className="btn btn-ghost" disabled={ocupado} onClick={() => rever(c, false)}>Rejeitar</button>
          </div>
        </article>
      ))}
      {ficheiroVideo && <EditorVideo file={ficheiroVideo} target="reels" maxSeconds={60} onConcluir={(r) => { setFicheiroVideo(null); setMedia({ jobId: r.jobId, url: r.resultUrl }); }} onCancelar={() => setFicheiroVideo(null)} />}
      {desenhar && <Cartaz produtos dados={{ etiqueta: loja?.name?.toUpperCase() || 'OFERTA', titulo: f.title }} usar={(x) => setMedia({ foto: x, url: URL.createObjectURL(x) })} fechar={() => setDesenhar(false)} />}
      {folha}
    </Tela>
  );
}
