'use client';
import { useEffect, useState } from 'react';
import { useCarrinho } from '@/lib/carrinho';
import { avisar } from '@/lib/avisos';
import { mt } from '@/lib/format';
import Folha from '@/components/financeiro/Folha';

const K = 'sokofy_depois';
const ler = () => { try { return JSON.parse(localStorage.getItem(K)) || []; } catch { return []; } };
const gravar = (l) => { try { localStorage.setItem(K, JSON.stringify(l)); window.dispatchEvent(new Event(K)); return true; } catch { return false; } };

export function GuardarDepois({ i }) {
  const { remover } = useCarrinho();
  async function guardar() {
    const id = i.productId || i.product?.id;
    // Só sai do carrinho se ficou mesmo guardado.
    if (!id || !gravar([...ler().filter((x) => x.id !== id), { id, qty: i.qty, name: i.name || i.product?.name }])) return avisar('Não foi possível guardar.', 'err');
    try { await remover(i.id); avisar('Guardado para depois.', 'ok'); } catch (e) { avisar(e?.message || 'Não foi possível retirar do carrinho.', 'err'); }
  }
  return <button type="button" className="cart-buy-one" onClick={guardar}>Guardar para depois</button>;
}

export function GuardadosDepois() {
  const { adicionar } = useCarrinho();
  const [l, setL] = useState([]), [aberta, setAberta] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => { const f = () => setL(ler()); f(); window.addEventListener(K, f); return () => window.removeEventListener(K, f); }, []);
  const tirar = (id) => gravar(ler().filter((x) => x.id !== id));
  async function repor(x) {
    setBusy(true);
    try { await adicionar(x.id, x.qty); tirar(x.id); } catch (e) { avisar(e?.message || 'Produto indisponível.', 'err'); }
    setBusy(false);
  }
  if (!l.length) return null;
  return (<>
    <button type="button" className="btn btn-soft btn-block" onClick={() => setAberta(true)}>Guardados para depois ({l.length})</button>
    {aberta && <Folha titulo="Guardados para depois" sub="Ficam só neste telemóvel" fechar={() => setAberta(false)}>
      {l.map((x) => <div key={x.id} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
        <span style={{ flex: 1 }}>{x.qty} × {x.name}</span>
        <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => repor(x)}>Ao carrinho</button>
        <button type="button" className="btn btn-soft btn-sm" onClick={() => tirar(x.id)}>Apagar</button>
      </div>)}
    </Folha>}
  </>);
}

export function RevisaoPedido({ f, linhas, total, fechar, confirmar }) {
  return (
    <Folha titulo="Rever o pedido" fechar={fechar} rodape={<button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={confirmar}>Confirmar e enviar pedido</button>}>
      {linhas.map((l) => <p key={l.productId}>{l.qty} × {l.name}</p>)}
      <p><b>Total: {mt(total)}</b></p>
      <p style={{ overflowWrap: 'anywhere' }}>{f.nome}<br />{f.tel}<br />{f.morada}{f.cidade ? `, ${f.cidade}` : ''}</p>
      <p>Pagamento: {f.pag}</p>
    </Folha>
  );
}

export function AoCarrinho({ id }) {
  const { adicionar } = useCarrinho();
  const [busy, setBusy] = useState(false);
  return <button type="button" className="btn btn-soft" style={{ width: '100%', marginBottom: 8 }} disabled={busy} onClick={async () => { setBusy(true); try { await adicionar(id, 1); avisar('Adicionado ao carrinho.', 'ok'); } catch (e) { avisar(e?.message || 'Não foi possível adicionar.', 'err'); } setBusy(false); }}>Adicionar ao carrinho</button>;
}
