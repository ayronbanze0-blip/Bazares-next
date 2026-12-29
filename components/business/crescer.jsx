'use client';
// Crescer: anúncios, promoções, Pro, selo de verificação e serviços. Regras e preços tirados dos ecrãs de cada módulo.
import { useState } from 'react';
import { mt, plural } from '@/lib/format';
import { eServico } from '@/lib/categorias';
import Grafico from '@/components/ecossistema/Grafico';
import { Grupo, Item, Numeros, Texto, Nada, Botoes, Chips, Num, Dados } from './Folhas';
import { PLANOS } from './gestao';

const dia = (d) => (d ? new Date(d).toLocaleDateString('pt-MZ', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const activo = (fim) => fim && new Date(fim) > new Date();
const estadoAd = (c) => (c.status === 'PENDENTE' ? 'analise' : c.status === 'REJEITADA' ? 'rejeitados' : activo(c.endsAt) ? 'activos' : 'terminados');
const ADS = [['activos', 'Activos'], ['analise', 'Em análise'], ['terminados', 'Terminados'], ['rejeitados', 'Rejeitados']];
const ctr = (v, c) => (v ? `${((c / v) * 100).toFixed(1).replace('.', ',')}%` : '—');

/* ── Anúncios ── */
function Ads({ abrir }) {
  return <Dados de="/ads">{(d) => {
    const l = d.mine || [], v = l.reduce((s, c) => s + (c.views || 0), 0), k = l.reduce((s, c) => s + (c.clicks || 0), 0);
    return <><Numeros n={[[v, 'Visualizações'], [k, 'Cliques'], [ctr(v, k), 'CTR']]} />
      <Botoes><a className="btn btn-primary" href="/ads">Criar anúncio</a></Botoes>
      <Grupo t="Campanhas">{ADS.map(([e, t]) => <Item key={e} ico="megaphone" t={t} v={l.filter((c) => estadoAd(c) === e).length} onClick={() => abrir('ads-campanhas', { e })} />)}</Grupo>
      <Grupo t="Ferramentas">
        <Item ico="wallet" t="Conta de anunciante" d="Saldo, cobranças e limite" onClick={() => abrir('anunciante')} />
        <Item ico="pulse" t="Relatório diário" onClick={() => abrir('ads-diario')} />
        <Item ico="sparkle" t="Simular o custo" onClick={() => abrir('ads-simular')} />
        <Item ico="book" t="Como funcionam os anúncios" onClick={() => abrir('ads-guia')} />
      </Grupo></>;
  }}</Dados>;
}
function Campanhas({ p, abrir }) {
  const [e, setE] = useState(p.e || 'todos');
  return <><Chips opcoes={[['todos', 'Todos'], ...ADS]} valor={e} mudar={setE} /><Dados de="/ads">{(d) => {
    const l = (d.mine || []).filter((c) => e === 'todos' || estadoAd(c) === e);
    return l.length ? <Grupo>{l.map((c) => <Item key={c.id} ico="megaphone" t={c.title} d={`${c.views || 0} visualizações · ${c.clicks || 0} cliques`} v={mt(c.paid || 0)} onClick={() => abrir('ads-campanha', { c })} />)}</Grupo> : <Nada>Nenhuma campanha aqui.</Nada>;
  }}</Dados></>;
}
const Campanha = ({ p: { c }, abrir }) => <>
  <Numeros n={[[c.views || 0, 'Visualizações'], [c.clicks || 0, 'Cliques'], [ctr(c.views, c.clicks || 0), 'CTR'], [mt(c.paid || 0), 'Pago']]} />
  <Grupo><Item t="Estado" v={{ activos: 'Activo', analise: 'Em análise', terminados: 'Terminado', rejeitados: 'Rejeitado' }[estadoAd(c)]} />{c.endsAt && <Item t="Termina" v={dia(c.endsAt)} />}{c.clicks > 0 && <Item t="Custo por clique (CPC)" v={mt(Math.round(Number(c.paid || 0) / c.clicks))} />}{c.views > 0 && <Item t="Custo por mil visualizações (CPM)" v={mt(Math.round((Number(c.paid || 0) / c.views) * 1000))} />}{c.link && <Item t="Ligação" d={c.link} />}</Grupo>
  <Grupo><Item ico="book" t="O que quer dizer CTR" onClick={() => abrir('ads-guia')} /></Grupo>
</>;
const Diario = ({ abrir }) => <Dados de="/ads">{(d) => (d.daily?.length ? <>{[['views', 'Visualizações'], ['clicks', 'Cliques']].map(([k, t]) => <Grupo key={k} t={t}><Grafico dados={d.daily.map((x) => ({ id: x.day, nome: dia(x.day), v: Number(x[k] || 0) }))} /></Grupo>)}<Grupo>{[...d.daily].reverse().map((x) => <Item key={x.day} ico="calendar" t={dia(x.day)} d={`${x.views || 0} visualizações`} v={`${x.clicks || 0} cliques`} onClick={() => abrir('ads-dia', { x })} />)}</Grupo></> : <Nada>Ainda não há dados diários.</Nada>)}</Dados>;
const Dia = ({ p: { x } }) => <Numeros n={[[x.views || 0, 'Visualizações'], [x.clicks || 0, 'Cliques'], [ctr(x.views, x.clicks || 0), 'CTR']]} />;
function Simular() {
  const [dias, setDias] = useState('7');
  return <Dados de="/ads">{(d) => <><Chips opcoes={[1, 3, 7, 15, 30].map((n) => [String(n), plural(n, 'dia')])} valor={dias} mudar={setDias} />
    <Numeros n={[[mt(d.pricePerDay || 0), 'Por dia'], [mt((d.pricePerDay || 0) * Number(dias)), 'Total']]} /><Botoes><a className="btn btn-primary" href="/ads">Criar anúncio</a></Botoes></>}</Dados>;
}
const AdsGuia = () => <Grupo>
  <Item ico="book" t="Onde aparece" d="No feed e no Explorar." />
  <Item ico="check" t="Análise" d="O anúncio é revisto antes de ir para o ar." />
  <Item ico="wallet" t="Pagamento" d="Pela carteira. Se for rejeitado, o valor volta para a carteira." />
  <Item ico="box" t="Imagem ou vídeo" d="Foto JPG, PNG ou WEBP, ou vídeo até 100 MB." />
  <Item ico="pulse" t="CTR" d="Cliques a dividir por visualizações." />
</Grupo>;

/* ── Promoções ── */
function Promocoes({ abrir }) {
  const [so, setSo] = useState('activas');
  return <><Chips opcoes={[['activas', 'Activas'], ['terminadas', 'Terminadas']]} valor={so} mudar={setSo} /><Dados de="/boosts">{(b) => <Dados de="/products/mine?limit=100">{(d) => {
    const todas = b.boosts || (Array.isArray(b) ? b : []), l = todas.filter((x) => Boolean(activo(x.endsAt)) === (so === 'activas'));
    const nome = (id) => (d.products || []).find((p) => p.id === id)?.name || 'Produto';
    return <>{l.length ? <Grupo>{l.map((x) => <Item key={x.id} ico="box" t={nome(x.productId)} d={`${plural(x.days, 'dia')} · até ${dia(x.endsAt)}`} v={Number(x.paid) ? mt(x.paid) : 'Grátis'} onClick={() => abrir('promocao', { x, nome: nome(x.productId) })} />)}</Grupo> : <Nada>Nada para mostrar.</Nada>}
      <Grupo><Item ico="megaphone" t="Promover um produto" onClick={() => abrir('produtos', { f: 'todos' })} /><Item ico="wallet" t="Preços das promoções" onClick={() => abrir('promo-precos')} /></Grupo></>;
  }}</Dados>}</Dados></>;
}
const Promocao = ({ p: { x, nome }, abrir }) => <><Grupo><Item t="Produto" d={nome} /><Item t="Início" v={dia(x.createdAt)} /><Item t="Fim" v={dia(x.endsAt)} /><Item t="Pago" v={Number(x.paid) ? mt(x.paid) : 'Grátis'} /></Grupo><Grupo><Item ico="box" t="Ver o produto" onClick={() => abrir('produto', { id: x.productId, nome })} /></Grupo></>;
const PromoPrecos = () => <Grupo>{PLANOS.map(([d, v]) => <Item key={d} ico="box" t={plural(d, 'dia')} d={`${mt(Math.round(v / d))} por dia`} v={mt(v)} />)}</Grupo>;

/* ── Pro ── */
function Pro({ abrir }) {
  return <Dados de="/pro/me">{(d) => <>
    <Numeros n={[[d.active ? 'Activo' : 'Inactivo', 'Sokofy Pro'], [mt(d.price || 0), 'Preço']]} />
    <Grupo><Item ico="sparkle" t="O que inclui" onClick={() => abrir('pro-beneficios')} />{d.active && <><Item t="Válido até" v={dia(d.proUntil)} /><Item t="Promoções grátis por usar" v={d.freeLeft ?? 0} onClick={() => abrir('produtos', { f: 'todos' })} /></>}<Item ico="users" t="Grátis e Pro, lado a lado" onClick={() => abrir('pro-comparar')} /></Grupo>
    <Botoes><a className="btn btn-primary" href="/pro">{d.active ? 'Gerir o Pro' : 'Activar o Pro'}</a></Botoes>
  </>}</Dados>;
}
const ProBeneficios = () => <><Grupo><Item ico="box" t="4 promoções de 1 dia por cada 30 dias" /><Item ico="briefcase" t="Até 20 vagas activas, em vez de 5" /></Grupo><Texto>Paga-se com a carteira e não se renova sozinho.</Texto></>;
const ProComparar = () => <><Grupo t="Vagas activas"><Item t="Grátis" v="5" /><Item t="Pro" v="20" /></Grupo><Grupo t="Promoções de 1 dia incluídas (30 dias)"><Item t="Grátis" v="0" /><Item t="Pro" v="4" /></Grupo></>;

/* ── Verificação ── */
function Verificacao({ abrir }) {
  return <Dados de="/soko-verification/me">{(d) => {
    const tem = d.active || d.permanente;
    return <><Numeros n={[[tem ? 'Activo' : 'Sem selo', 'Selo'], [d.seguidores ?? '—', 'Seguidores']]} />
      <Grupo><Item ico="pulse" t="Progresso para o selo grátis" onClick={() => abrir('selo-progresso')} /><Item ico="book" t="Como funciona o selo" onClick={() => abrir('selo-guia')} /><Item ico="clipboard" t="Antes de pedir" d="O que falta no perfil" onClick={() => abrir('elegibilidade')} /></Grupo>
      <Botoes><a className="btn btn-primary" href="/soko-verification">{tem ? 'Gerir o selo' : 'Verificar conta'}</a></Botoes></>;
  }}</Dados>;
}
const SeloProgresso = () => <Dados de="/soko-verification/me">{(d) => (d.minimo ? <><Numeros n={[[d.seguidores || 0, 'Os seus seguidores'], [d.minimo, 'Meta']]} /><div className="fl-barra"><i style={{ width: `${Math.min(100, ((d.seguidores || 0) / d.minimo) * 100)}%` }} /></div><Texto>{d.permanente ? 'Já tem o selo permanente.' : `Faltam ${Math.max(0, d.minimo - (d.seguidores || 0))} seguidores para o selo permanente grátis.`}</Texto></> : <Nada>Sem meta disponível.</Nada>)}</Dados>;
const SeloGuia = () => <Dados de="/soko-verification/me">{(d) => <Grupo>
  <Item ico="wallet" t="Selo pago" d="Vale 30 dias e não se renova sozinho." v={d.price != null ? mt(d.price) : undefined} />
  {d.minimo ? <Item ico="users" t="Selo grátis e permanente" d={`A partir de ${d.minimo} seguidores.`} /> : null}
</Grupo>}</Dados>;

/* ── Serviços ── */
const meusServicos = (d) => (d.products || []).filter((p) => eServico(p.category));
function Servicos({ abrir }) {
  return <Dados de="/products/mine?limit=100">{(d) => {
    const l = meusServicos(d);
    return <><Numeros n={[[l.length, 'Serviços publicados'], [l.reduce((s, p) => s + (p.views || 0), 0), 'Visualizações']]} />
      <Botoes><a className="btn btn-primary" href="/servicos/novo">Oferecer um serviço</a><a className="btn btn-ghost" href="/servicos">Ver o mercado</a></Botoes>
      {l.length ? <Grupo t="Os meus serviços">{l.map((x) => <Item key={x.id} ico="tools" t={x.name} d={`${x.views || 0} visualizações`} v={mt(x.price)} onClick={() => abrir('produto', { id: x.id, nome: x.name })} />)}</Grupo> : <Nada>Ainda não publicou serviços.</Nada>}
      <Grupo><Item ico="clipboard" t="Reservas e clientes" d="Resumo dos pedidos recebidos" onClick={() => abrir('servicos-resumo')} /><Item ico="sparkle" t="Quanto cobrar" d="Calculadora por hora" onClick={() => abrir('calc-servico')} /></Grupo></>;
  }}</Dados>;
}
function CalcServico() {
  const [hora, setHora] = useState(''), [horas, setHoras] = useState(1), [mat, setMat] = useState(0);
  return <><Num rotulo="Valor da sua hora (MT)" valor={hora} mudar={setHora} /><Num rotulo="Horas de trabalho" valor={horas} mudar={setHoras} /><Num rotulo="Materiais e transporte (MT)" valor={mat} mudar={setMat} />
    <Numeros n={[[mt(Number(hora) * Number(horas) + Number(mat)), 'Preço sugerido pelos seus valores']]} /></>;
}

export const CRESCER = {
  ads: { titulo: 'Soko Ads', C: Ads }, 'ads-campanhas': { titulo: 'Campanhas', C: Campanhas }, 'ads-campanha': { titulo: (p) => p.c.title, C: Campanha },
  'ads-diario': { titulo: 'Relatório diário', C: Diario }, 'ads-dia': { titulo: (p) => dia(p.x.day), C: Dia }, 'ads-simular': { titulo: 'Simular o custo', C: Simular },
  'ads-guia': { titulo: 'Como funcionam os anúncios', C: AdsGuia }, promocoes: { titulo: 'Promoções', C: Promocoes }, promocao: { titulo: 'Promoção', C: Promocao },
  'promo-precos': { titulo: 'Preços das promoções', C: PromoPrecos }, pro: { titulo: 'Soko Pro', C: Pro }, 'pro-beneficios': { titulo: 'O que inclui', C: ProBeneficios },
  'pro-comparar': { titulo: 'Grátis e Pro', C: ProComparar }, verificacao: { titulo: 'Sokofy Verification', C: Verificacao }, 'selo-progresso': { titulo: 'Progresso', C: SeloProgresso },
  'selo-guia': { titulo: 'Como funciona o selo', C: SeloGuia }, servicos: { titulo: 'Soko Service', C: Servicos }, 'calc-servico': { titulo: 'Quanto cobrar', C: CalcServico },
};
