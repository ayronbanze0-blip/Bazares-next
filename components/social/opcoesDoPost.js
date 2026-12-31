// Opções do menu ⋯ de uma publicação: umas para o dono, outras para quem vê.
import { copiarLigacao, guardarFoto } from '@/lib/partilhar';

export function opcoesDoPost({ proprio, autor, bazar, sellerId, seguindo, foto, produto, reel, editar, logado, ir, urlPublica, apagar, deixarDeSeguir, adicionarAmigo, esconder, silenciarLoja, setPainel, pedirLogin }) {
  return proprio
    ? [[
      { ico: 'eye', label: 'Ver publicação', run: () => window.location.assign(urlPublica()) },
      { ico: 'link', label: 'Partilhar', run: () => copiarLigacao(urlPublica()) },
      { ico: 'settings', label: 'Editar', run: () => ir(editar) },
    ], [{ ico: 'close', label: 'Apagar', danger: true, run: apagar }]]
    : [[
      seguindo && bazar.id && { ico: 'userMinus', label: 'Deixar de seguir', run: deixarDeSeguir },
      !bazar.id && sellerId && { ico: 'userPlus', label: 'Adicionar amigo', run: adicionarAmigo },
      { ico: 'eyeOff', label: 'Não quero ver isto', run: esconder },
      !autor && bazar.id && { ico: 'bellOff', label: 'Silenciar esta loja', run: silenciarLoja },
      foto && { ico: 'image', label: 'Guardar foto', run: () => guardarFoto(foto) },
      { ico: 'link', label: 'Copiar ligação', run: () => copiarLigacao(urlPublica()) },
      sellerId && { ico: 'slash', label: bazar.id ? 'Bloquear loja' : 'Bloquear pessoa', danger: true, run: () => (logado ? setPainel('bloquear') : pedirLogin()) },
    ], [{ ico: 'flag', label: `Denunciar ${produto ? 'produto' : reel ? 'reel' : 'publicação'}`, danger: true, run: () => (logado ? setPainel('denuncia') : pedirLogin()) }]];

}
