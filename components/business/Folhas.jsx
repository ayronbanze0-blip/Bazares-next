'use client';
// Folhas em cadeia: cada ecrã é uma folha cheia; `abrir(id, p)` empilha outra por cima. Voltar fecha uma, X fecha todas.
// Um ecrã = { titulo: texto | (p) => texto, C: componente({ p, abrir }) }.
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { guardarCadeia, lerCadeia, folhaDoLink, regressou } from '@/lib/cadeia-memoria';
import { useSession } from '@/lib/session';
import Link from 'next/link';
import Camada from '@/components/ui/Camada';
import ErrorBoundary from '@/components/ErrorBoundary';
import Icone from '@/components/Icone';
import Banca from '@/components/ui/Banca';
import { useDados } from '@/components/servicos/Base';

// opcoes (facultativas): chave = guarda e repõe a cadeia; links = ecrãs que podem abrir por ?folha=<id> (sem parâmetros).
// Contexto da folha: qualquer ecrã sabe o seu nível e pode voltar a um anterior.
const ContextoFolha = createContext({ nivel: 0, voltarA: () => {} });
export const useFolha = () => useContext(ContextoFolha);

export function useCadeia(ecras, { chave, links } = {}) {
  const [pilha, setPilha] = useState([]);
  const [frente, setFrente] = useState([]); // folhas fechadas pelo trilho, para poder avançar
  const lida = useRef(null);
  useEffect(() => {
    if (!chave) return;
    if (lida.current !== chave) {
      lida.current = chave;
      const id = links && folhaDoLink(window.location.search, links);
      const antes = regressou() ? lerCadeia(chave, ecras) : [];
      if (antes.length) setPilha(antes);
      else if (id && ecras[id]) setPilha([{ id, p: {}, chave: `${id}-0` }]);
      return;
    }
    guardarCadeia(chave, pilha);
  }, [chave, pilha]); // eslint-disable-line react-hooks/exhaustive-deps
  const abrir = (id, p = {}) => { if (ecras[id]) setFrente([]); if (ecras[id]) setPilha((v) => [...v, { id, p, chave: `${id}-${v.length}` }]); };
  const folhas = pilha.map((n, i) => {
    const { titulo, C } = ecras[n.id];
    const nome = (x) => { const t = ecras[x.id].titulo; return typeof t === 'function' ? t(x.p) : t; };
    const voltarA = (nivel) => { setFrente(pilha.slice(nivel + 1)); setPilha((v) => v.slice(0, nivel + 1)); };
    const seguinte = i === pilha.length - 1 ? frente[0] : null;
    return (
      <Camada key={n.chave} cheia titulo={nome(n)} trilho={pilha.slice(0, i).map((x, j) => ({ t: nome(x), ir: () => voltarA(j) }))}
        fechar={() => setPilha((v) => v.slice(0, i))} fecharTudo={i ? () => setPilha([]) : undefined}>
        <ContextoFolha.Provider value={{ nivel: i, voltarA }}><ErrorBoundary nome={`folha:${n.id}`} compacto><C p={n.p} abrir={abrir} /></ErrorBoundary>{seguinte && <button type="button" className="btn btn-ghost btn-block" onClick={() => { setPilha((v) => [...v, seguinte]); setFrente((v) => v.slice(1)); }}>Avançar: {nome(seguinte)} ›</button>}</ContextoFolha.Provider>
        {ecras.financas && LOCAIS[n.id] && <CamposLocais ecra={n.id} p={n.p} />}
      </Camada>
    );
  });
  return [abrir, folhas];
}

// Campos pessoais do vendedor, guardados só neste aparelho (sem servidor). [chave, rótulo, tipo]
const nota = (r = 'Notas') => ['nota', r, 'textarea'];
const LOCAIS = {
  financas: [['meta', 'Meta de vendas do mês (MT)', 'number'], ['despesas', 'Despesas do mês (MT)', 'number'], nota()],
  vendas: [nota('Notas sobre as vendas')],
  'por-produto': [nota('O que repor ou reforçar')],
  'produto-vendas': [['custo', 'Custo por unidade (MT)', 'number'], ['fornecedor', 'Fornecedor', 'text'], nota()],
  saldo: [['reserva', 'Quanto quer guardar (MT)', 'number'], nota()],
  investimentos: [['orcamento', 'Orçamento mensal de publicidade (MT)', 'number'], nota()],
  encomendas: [nota('Lembretes das entregas')],
  encomenda: [['estafeta', 'Quem entrega', 'text'], ['data', 'Entregar até', 'date'], nota('Nota interna')],
  clientes: [nota('Ideias para os clientes')],
  cliente: [['bairro', 'Bairro ou referência', 'text'], ['contacto', 'Outro contacto', 'tel'], nota('Preferências do cliente')],
  catalogo: [['repor', 'Próxima reposição', 'date'], nota('O que comprar')],
  produto: [['custo', 'Custo por unidade (MT)', 'number'], ['fornecedor', 'Fornecedor', 'text'], ['minimo', 'Avisar-me com quantas unidades', 'number']],
  loja: [['horario', 'Horário de atendimento', 'text'], ['entregas', 'Zonas e preços de entrega', 'textarea']],
  'loja-divulgar': [['mensagem', 'A minha mensagem de divulgação', 'textarea'], ['proxima', 'Próxima publicação', 'date']],
  avaliacoes: [['resposta', 'Resposta habitual de agradecimento', 'textarea']],
  ads: [['publico', 'Público que quer alcançar', 'text'], nota('Ideias de anúncios')],
  promocoes: [['datas', 'Próxima promoção', 'date'], nota('Produtos a promover')],
  vagas: [nota('Perfil que procura')], candidatura: [['entrevista', 'Data da entrevista', 'date'], nota('Impressões')],
  eventos: [['orcamento', 'Orçamento do evento (MT)', 'number'], nota('Lista de tarefas')],
  aprender: [nota('Ideias de conteúdos')], servicos: [['horario', 'Dias disponíveis', 'text'], nota('Condições do serviço')],
};
function CamposLocais({ ecra, p }) {
  const { user } = useSession();
  const item = p.o?.id ?? p.x?.k ?? p.id ?? p.k ?? '';
  const chave = `sokofy:campos:${user?.id || ''}:${ecra}:${item}`;
  const [v, setV] = useState(() => { try { return JSON.parse(localStorage.getItem(chave)) || {}; } catch { return {}; } });
  const [falhou, setFalhou] = useState(false);
  // Aparece um instante depois, para a folha não focar um campo e abrir o teclado sozinha.
  const [pronto, setPronto] = useState(false);
  useEffect(() => { const t = setTimeout(() => setPronto(true), 60); return () => clearTimeout(t); }, []);
  const mudar = (k, x) => {
    const novo = { ...v, [k]: x }; setV(novo);
    try { localStorage.setItem(chave, JSON.stringify(novo)); setFalhou(false); } catch { setFalhou(true); }
  };
  if (!pronto) return null;
  return (
    <details className="fl-grupo fl-notas" data-sem-aviso={falhou ? undefined : ''}>
      <summary>Os meus apontamentos</summary>
      {LOCAIS[ecra].map(([k, r, t]) => {
        const props = { value: v[k] || '', onChange: (e) => mudar(k, e.target.value) };
        return <label className="fl-campo" key={k}>{r}{t === 'textarea' ? <textarea rows={3} {...props} /> : <input type={t} {...props} />}</label>;
      })}
      <p className="fl-texto">{falhou ? 'Não foi possível guardar neste aparelho.' : 'Guardado automaticamente, só neste telemóvel. Os clientes não vêem.'}</p>
    </details>
  );
}

export const Grupo = ({ t, children }) => <section className="fl-grupo">{t && <h4>{t}</h4>}<div className="fl-lista">{children}</div></section>;

export function Item({ ico, img, t, d, v, onClick, href }) {
  const dentro = <>
    {(ico || img) && <span className="fl-ico">{img ? <img src={img} alt="" loading="lazy" /> : <Icone n={ico} s={18} />}</span>}
    <span className="fl-txt"><b>{t}</b>{d && <small>{d}</small>}</span>
    {v != null && <span className="fl-v">{v}</span>}
    {(onClick || href) && <Icone n="chevronRight" s={15} w={2.4} />}
  </>;
  if (href) return <Link className="fl-item" href={href} onClick={onClick}>{dentro}</Link>;
  if (onClick) return <button type="button" className="fl-item" onClick={onClick}>{dentro}</button>;
  return <div className="fl-item">{dentro}</div>;
}

export const Numeros = ({ n }) => <div className="fl-nums">{n.map(([v, l]) => <div className="fl-num" key={l}><b>{v}</b><span>{l}</span></div>)}</div>;
export const Texto = ({ children }) => <p className="fl-texto">{children}</p>;
export const Nada = ({ children }) => <div className="fl-vazio"><Banca />
  <p>{children}</p></div>;
export const Botoes = ({ children }) => <div className="fl-botoes">{children}</div>;
export const Chips = ({ opcoes, valor, mudar }) => <div className="fl-chips">{opcoes.map(([k, t]) => <button type="button" key={k} aria-pressed={valor === k} onClick={() => mudar(k)}>{t}</button>)}</div>;
export const Num = ({ rotulo, valor, mudar, min = 0, conta = true }) => <label className="fl-campo" data-sem-aviso={conta ? '' : undefined}>{rotulo}<input type="number" inputMode="decimal" min={min} value={valor} onChange={(e) => mudar(e.target.value)} /></label>;

// Carrega um endpoint e só desenha quando há dados; o erro aparece com "Tentar de novo".
export function Dados({ de, children }) {
  const { d, erro, carregar } = useDados(de);
  if (erro) return <><Nada>{erro}</Nada><Botoes><button type="button" className="btn btn-ghost" onClick={carregar}>Tentar de novo</button></Botoes></>;
  if (!d) return <Nada>A carregar…</Nada>;
  return children(d, carregar);
}
