// Colecções iguais em todos os aparelhos. O telemóvel continua a funcionar sem rede: o que mudar fica marcado
// como «por enviar» e segue na próxima sincronização.
const mesmos = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// local/servidor: { nome: [{url,t}] } · estado: { sujas: { nome: n }, vistas: [nomes que já estiveram no servidor] }
export function juntar(local, servidor, { sujas = {}, vistas = [] } = {}) {
  const coleccoes = {}, enviar = [], apagar = [], novasVistas = [];
  for (const n of new Set([...Object.keys(local), ...Object.keys(servidor), ...Object.keys(sujas)])) {
    const aqui = local[n], la = servidor[n];
    if (sujas[n]) { // a mudança feita neste telemóvel manda
      if (aqui) coleccoes[n] = aqui;
      if (aqui?.length) enviar.push(n); else if (la) apagar.push(n);
    } else if (la) {
      // Primeira vez nos dois lados: junta, para nada se perder. Depois manda o servidor.
      coleccoes[n] = aqui && !vistas.includes(n) ? [...aqui, ...la.filter((x) => !aqui.some((y) => y.url === x.url))] : la;
      if (!mesmos(coleccoes[n], la)) enviar.push(n);
    } else if (!vistas.includes(n) || aqui?.length === 0) { // só existe aqui
      coleccoes[n] = aqui;
      if (aqui.length) enviar.push(n);
    } // senão: foi apagada noutro aparelho
    if (la) novasVistas.push(n);
  }
  return { coleccoes, enviar, apagar, vistas: novasVistas };
}

const ler = (loja, k) => { try { return JSON.parse(loja.getItem(k)) || {}; } catch { return {}; } };
const chaves = (userId) => [`bz_coleccoes_${userId}`, `bz_coleccoes_sync_${userId}`];

export function marcar(userId, antes, depois, loja = localStorage) {
  if (!userId) return;
  const [, ke] = chaves(userId), e = ler(loja, ke);
  e.sujas ||= {};
  for (const n of new Set([...Object.keys(antes), ...Object.keys(depois)])) {
    if (!mesmos(antes[n], depois[n])) e.sujas[n] = (e.sujas[n] || 0) + 1;
  }
  loja.setItem(ke, JSON.stringify(e));
}

let fila = Promise.resolve();
// Uma sincronização de cada vez. Devolve false se não houve rede (nada é alterado nem apagado).
export function sincronizar(userId, request, loja = localStorage) {
  if (!userId) return Promise.resolve(false);
  fila = fila.then(async () => {
    const [kc, ke] = chaves(userId);
    const lista = (await request('GET', '/extras/coleccoes'))?.data?.items;
    if (!Array.isArray(lista)) return false;
    const servidor = Object.fromEntries(lista.map((c) => [c.nome, c.itens]));
    const estado = ler(loja, ke), r = juntar(ler(loja, kc), servidor, estado);
    loja.setItem(kc, JSON.stringify(r.coleccoes));
    const vistas = new Set(r.vistas), feitas = [];
    for (const n of r.enviar) {
      try { await request('POST', '/extras/coleccoes', { body: { nome: n, itens: r.coleccoes[n] } }); vistas.add(n); feitas.push(n); } catch {}
    }
    for (const n of r.apagar) {
      try { await request('DELETE', '/extras/coleccoes', { params: { nome: n } }); vistas.delete(n); feitas.push(n); } catch {}
    }
    // Relê o estado: uma mudança feita durante o envio continua por enviar.
    const agora = ler(loja, ke), sujas = { ...(agora.sujas || {}) };
    for (const n of Object.keys(estado.sujas || {})) {
      const pendente = r.enviar.includes(n) || r.apagar.includes(n);
      if ((!pendente || feitas.includes(n)) && sujas[n] === estado.sujas[n]) delete sujas[n];
    }
    loja.setItem(ke, JSON.stringify({ sujas, vistas: [...vistas] }));
    return true;
  }).catch(() => false);
  return fila;
}
