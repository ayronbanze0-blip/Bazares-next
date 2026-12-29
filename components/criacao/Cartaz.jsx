'use client';
import { useEffect, useRef, useState } from 'react';
import Camada from '@/components/ui/Camada';
import { Chips } from '@/components/business/Folhas';
import { Cores, Imagem, exportar, paraFicheiro } from '@/components/criacao/Desenho';
import { TEMAS, carregarImagem } from '@/lib/bilhete';
import { ESTILOS, FORMATOS, PADRAO_CARTAZ, desenharCartaz, qrValido } from '@/lib/cartaz';
import { useMeuBazar } from '@/lib/meu-bazar';
import { useDados } from '@/components/servicos/Base';
import { origemPublica } from '@/lib/partilhar';

const GUARDA = 'sk-cartaz-estilo';
function estiloGuardado() {
  try {
    const g = JSON.parse(localStorage.getItem(GUARDA));
    return { modelo: ESTILOS.some(([k]) => k === g?.modelo) ? g.modelo : PADRAO_CARTAZ.modelo, tema: Object.hasOwn(TEMAS, g?.tema) ? g.tema : PADRAO_CARTAZ.tema, formato: FORMATOS.some(([k]) => k === g?.formato) ? g.formato : PADRAO_CARTAZ.formato };
  } catch { return { ...PADRAO_CARTAZ }; }
}
const fotoDe = (p) => p?.images?.[0]?.url || p?.image || '';

// Os meus produtos como fonte da fotografia (usado nos anúncios).
function FotoDeProduto({ escolher }) {
  const { d } = useDados('/products/mine?limit=100');
  const l = (d?.products || []).filter(fotoDe);
  if (!l.length) return null;
  return <select className="input" value="" aria-label="Usar a foto de um produto" onChange={(ev) => { const p = l.find((y) => String(y.id) === ev.target.value); if (p) escolher(fotoDe(p)); }}>
    <option value="">Usar a foto de um produto…</option>{l.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
  </select>;
}

/**
 * dados: { etiqueta, titulo, destaque, linhas, qr, legenda, imagem }
 * usar: recebe o ficheiro pronto (anúncios). comLoja: o QR abre a loja de quem cria. produtos: oferece fotos dos produtos.
 */
export default function Cartaz({ dados, fechar, usar, comLoja, produtos }) {
  const [estilo, setEstilo] = useState(PADRAO_CARTAZ);
  const [titulo, setTitulo] = useState(dados.titulo || ''), [destaque, setDestaque] = useState(dados.destaque || ''), [mensagem, setMensagem] = useState('');
  const [imagem, setImagem] = useState(dados.imagem || ''), [posicao, setPosicao] = useState(50);
  const [falhou, setFalhou] = useState(false), [ocupado, setOcupado] = useState(false);
  const tela = useRef(null);
  const loja = useMeuBazar();
  const qr = comLoja ? (loja?.slug ? `${origemPublica()}/loja/${loja.slug}` : '') : qrValido(dados.qr);
  useEffect(() => { setEstilo(estiloGuardado()); }, []);
  const mudar = (parte) => { const n = { ...estilo, ...parte }; setEstilo(n); try { localStorage.setItem(GUARDA, JSON.stringify(n)); } catch {} };
  const linhas = JSON.stringify(dados.linhas || []);
  useEffect(() => {
    let vivo = true;
    Promise.all([carregarImagem(imagem), document.fonts?.ready]).then(([img]) => {
      if (!vivo || !tela.current) return;
      setFalhou(!!imagem && !img);
      desenharCartaz(tela.current, { etiqueta: dados.etiqueta, titulo, destaque, mensagem, linhas: JSON.parse(linhas), qr, legenda: dados.legenda }, { ...estilo, posicao }, img);
    });
    return () => { vivo = false; };
  }, [imagem, titulo, destaque, mensagem, linhas, qr, estilo, posicao, dados.etiqueta, dados.legenda]);

  const enviar = async () => {
    setOcupado(true);
    const f = await paraFicheiro(tela.current, titulo, 'image/jpeg');
    setOcupado(false);
    if (f) { usar(f); fechar(); }
  };
  return (
    <Camada titulo={usar ? 'Imagem do anúncio' : 'Criar cartaz'} fechar={fechar}>
      <div className="bil-editor" data-sem-aviso="">
        <canvas ref={tela} className="bil" role="img" aria-label={`Cartaz: ${titulo} ${destaque}`} />
        {falhou && <p className="fl-texto">A foto não carregou. Escolha outra imagem.</p>}
        <label className="fl-campo">Título<input value={titulo} maxLength={80} onChange={(ev) => setTitulo(ev.target.value)} /></label>
        <label className="fl-campo">Destaque<input value={destaque} maxLength={18} placeholder="Ex.: -20% ou 450 MT" onChange={(ev) => setDestaque(ev.target.value)} /></label>
        <label className="fl-campo">Mensagem (opcional)<input value={mensagem} maxLength={80} placeholder="Ex.: Só este fim-de-semana" onChange={(ev) => setMensagem(ev.target.value)} /></label>
        <h4>Modelo</h4>
        <Chips opcoes={ESTILOS} valor={estilo.modelo} mudar={(modelo) => mudar({ modelo })} />
        <h4>Tamanho</h4>
        <Chips opcoes={FORMATOS} valor={estilo.formato} mudar={(formato) => mudar({ formato })} />
        <h4>Cores</h4>
        <Cores valor={estilo.tema} mudar={(tema) => mudar({ tema })} />
        {estilo.modelo !== 'cor' && <>
          <h4>Imagem</h4>
          <Imagem tem={!!imagem} escolher={setImagem} retirar={() => setImagem('')} />
          {produtos && <FotoDeProduto escolher={setImagem} />}
          {imagem && <label className="fl-campo">Posição da imagem<input type="range" min="0" max="100" value={posicao} onChange={(ev) => setPosicao(Number(ev.target.value))} /></label>}
        </>}
        <div className="sv-botoes">
          {usar
            ? <button type="button" className="btn btn-primary" disabled={ocupado} onClick={enviar}>Usar neste anúncio</button>
            : <button type="button" className="btn btn-primary" onClick={() => exportar(tela.current, titulo, true)}>Partilhar</button>}
          <button type="button" className="btn btn-ghost" onClick={() => exportar(tela.current, titulo)}>Descarregar</button>
        </div>
      </div>
    </Camada>
  );
}
