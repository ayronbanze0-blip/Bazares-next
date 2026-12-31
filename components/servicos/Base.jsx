'use client';
// Peças comuns das páginas de serviços (Jobs, Ads, Events, Learn, Pro, Verificação): cabeçalho, passos, estados e um só modo de pagar.
import ItemFolha from '@/components/ui/ItemFolha';
import Barra from '@/components/ecossistema/Barra';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { uuid } from '@/lib/dinheiro';
import Icone from '@/components/Icone';
import Camada from '@/components/ui/Camada';
import { Resultado } from '@/components/financeiro/Folha';
import { FluxoDeposito } from '@/components/financeiro/fluxos';

export function useDados(caminho) {
  const [d, setD] = useState(null), [erro, setErro] = useState('');
  const carregar = useCallback(() => request('GET', caminho)
    .then((r) => { setD(r?.data || {}); setErro(''); })
    .catch((e) => setErro(e?.message || 'Não foi possível carregar.')), [caminho]);
  useEffect(() => { carregar(); }, [carregar]);
  return { d, erro, carregar };
}

// Acções sem dinheiro (publicar, retirar, aprovar): bloqueia o botão e mostra o resultado.
export function useAccao(depois) {
  const [ocupado, setOcupado] = useState(false), [msg, setMsg] = useState(null);
  const correr = async (fn, sucesso) => {
    if (ocupado) return false;
    setOcupado(true); setMsg(null);
    try { const r = await fn(); setMsg({ ok: true, texto: typeof sucesso === 'function' ? sucesso(r) : sucesso }); await depois?.(); return true; }
    catch (e) { setMsg({ ok: false, texto: e?.message || 'Não foi possível concluir.' }); return false; }
    finally { setOcupado(false); }
  };
  return { ocupado, msg, correr, limpar: () => setMsg(null) };
}

export const Mensagem = ({ m }) => (m ? <p className={`alert ${m.ok ? 'a-ok' : 'a-err'}`} role={m.ok ? 'status' : 'alert'}>{m.texto}</p> : null);

export function Pagina({ icone, titulo, repetido = false, frase, preco, passos, children }) {
  return (
    <div className="sv">
      <Barra />
      <header className="sv-hero">
        <span className="sv-hero-ico"><Icone n={icone} s={24} w={2} /></span>
        <h1 className={repetido ? 'tb-dup' : undefined}>{titulo}</h1>
        <p>{frase}</p>
        {preco && <span className="sv-preco-pill">{preco}</span>}
      </header>
      {passos && (
        <ol className="sv-passos" aria-label="Como funciona">
          {passos.map((p, i) => <li key={p}><b>{i + 1}</b><span>{p}</span></li>)}
        </ol>
      )}
      {children}
    </div>
  );
}

export const Abas = ({ opcoes, valor, mudar }) => (
  <div className="sv-abas" role="tablist">
    {opcoes.map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={valor === k} onClick={() => mudar(k)}>{t}</button>)}
  </div>
);

export function Estado({ d, erro, tentar }) {
  if (d) return null;
  if (erro) return <div className="sv-vazio" role="alert"><Icone n="alertTriangle" s={26} w={1.8} /><b>{erro}</b><button type="button" className="btn btn-ghost" onClick={tentar}>Tentar outra vez</button></div>;
  return <div aria-busy="true" aria-label="A carregar">{[0, 1, 2].map((i) => <div key={i} className="sv-sk nx-sk" />)}</div>;
}

export const Vazio = ({ icone, titulo, texto, children }) => (
  <div className="sv-vazio"><Icone n={icone} s={28} w={1.6} /><b>{titulo}</b>{texto && <p>{texto}</p>}{children}</div>
);

export function Campo({ rotulo, ajuda, como = 'input', children, ...p }) {
  const id = useId(), El = como;
  return (
    <div className="fg">
      <label htmlFor={id}>{rotulo}</label>
      <El id={id} {...p}>{children}</El>
      {ajuda && <small className="sv-ajuda">{ajuda}</small>}
    </div>
  );
}

export const Etiqueta = ({ tom = 'neutro', children }) => <span className={`sv-tag sv-tag--${tom}`}>{children}</span>;

// ── Pagamento ──
// pagar({ titulo, detalhe, preco, nota, campo: { rotulo, valor }, enviar(pedidoId, valorDoCampo), sucesso, depois() })
// Mostra o preço e o saldo; se faltar dinheiro, deixa carregar a carteira sem sair da folha.
// O pedidoId é o mesmo enquanto a folha estiver aberta: repetir o envio não cobra duas vezes onde o servidor o usa.
export function usePagamento() {
  const [p, setP] = useState(null);
  const pagar = (pedido) => setP({ ...pedido, id: uuid() });
  return [pagar, p ? <FolhaPagar key={p.id} p={p} fechar={() => setP(null)} /> : null];
}

function FolhaPagar({ p, fechar }) {
  const [saldo, setSaldo] = useState(null), [vista, setVista] = useState('rever');
  const [ocupado, setOcupado] = useState(false), [erro, setErro] = useState(''), [campo, setCampo] = useState(p.campo?.valor || '');
  const trava = useRef(false);
  const gratis = !(p.preco > 0);
  // Mostra o disponível: o dinheiro retido não paga nada.
  const lerSaldo = useCallback(() => request('GET', '/wallet/summary', { ttl: 0 })
    .then((r) => { const n = Number(r?.data?.available ?? r?.data?.balance); setSaldo(Number.isFinite(n) ? n : NaN); })
    .catch(() => setSaldo(NaN)), []); // sem saldo, deixa pagar na mesma: quem valida é o servidor
  useEffect(() => { if (!gratis) lerSaldo(); }, [gratis, lerSaldo]);
  const sabe = Number.isFinite(saldo), falta = sabe ? Math.max(0, p.preco - saldo) : 0;

  async function confirmar(e) {
    e.preventDefault();
    if (trava.current) return;
    if (p.campo && !campo.trim()) return setErro(`Preencha: ${p.campo.rotulo}.`);
    trava.current = true; setOcupado(true); setErro('');
    try { await p.enviar(p.id, campo.trim()); setVista('feito'); p.depois?.(); }
    catch (x) { setErro(x?.message || 'Não foi possível concluir.'); if (!gratis) lerSaldo(); }
    trava.current = false; setOcupado(false);
  }

  const titulo = vista === 'carregar' ? 'Carregar carteira' : vista === 'feito' ? '' : gratis ? 'Confirmar' : 'Pagar';
  return (
    <Camada titulo={titulo || undefined} rotulo="Pagamento" fechar={() => { if (!trava.current) fechar(); }}>
      {vista === 'feito' ? <><Resultado ok titulo="Feito!" texto={p.sucesso} fechar={fechar} />{!gratis && <ItemFolha ico="wallet" titulo="Ver o movimento" texto={`${mt(p.preco)} no histórico da carteira`} href="/carteira/historico" />}</>
        : vista === 'carregar' ? (
          <>
            <button type="button" className="btn btn-ghost btn-sm sv-voltar" onClick={() => { setVista('rever'); lerSaldo(); }}><Icone n="chevronLeft" s={15} w={2.4} /> Voltar ao pagamento</button>
            <p className="sv-falta">Faltam <b>{mt(falta)}</b> para este pagamento.</p>
            <FluxoDeposito fechar={() => { setVista('rever'); lerSaldo(); }} aoMudar={lerSaldo} />
          </>
        ) : (
          <form onSubmit={confirmar}>
            <div className="sv-recibo">
              <div><span><b>{p.titulo}</b>{p.detalhe && <small>{p.detalhe}</small>}</span><strong>{gratis ? 'Grátis' : mt(p.preco)}</strong></div>
              {!gratis && <div><span>Saldo disponível</span><span>{saldo === null ? 'A ver…' : sabe ? mt(saldo) : '—'}</span></div>}
              {!gratis && sabe && !falta && <div><span>Fica com</span><span>{mt(saldo - p.preco)}</span></div>}
            </div>
            {p.campo && <Campo rotulo={p.campo.rotulo} value={campo} maxLength={80} onChange={(e) => setCampo(e.target.value)} />}
            {p.nota && <p className="sv-nota">{p.nota}</p>}
            {erro && <p className="alert a-err" role="alert">{erro}</p>}
            {falta > 0 ? (
              <>
                <p className="sv-falta" role="status">Faltam <b>{mt(falta)}</b>.</p>
                <button type="button" className="btn btn-primary btn-block" onClick={() => setVista('carregar')}><Icone n="plus" s={17} w={2.4} /> Carregar com M-Pesa ou e-Mola</button>
              </>
            ) : (
              <button type="submit" className="btn btn-primary btn-block" disabled={ocupado || (!gratis && saldo === null)}>
                {ocupado ? 'A processar…' : gratis ? 'Confirmar' : `Pagar ${mt(p.preco)}`}
              </button>
            )}
          </form>
        )}
    </Camada>
  );
}
