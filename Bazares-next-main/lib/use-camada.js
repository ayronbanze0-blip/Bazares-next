'use client';
import { useEffect, useId, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { bloquear, libertar } from './scroll-lock';
import { empilhar, retirar, eTopo } from './camadas';
import { registarVoltar } from './voltar';

// Camada de ecrã inteiro com DOM próprio (visor de publicação): scroll bloqueado, Esc, "voltar" e mudança de rota.
// Devolve `dispensar`, a saída pela pessoa (só essa consome a entrada no histórico).
export function useCamada(fechar) {
  const id = useId(), dispensou = useRef(false), sair = useRef(fechar);
  sair.current = fechar;
  const dispensar = () => { dispensou.current = true; sair.current?.(); };
  const rota = usePathname(), rota0 = useRef(rota);
  useEffect(() => { if (rota0.current !== rota) sair.current?.(); }, [rota]);
  useEffect(() => {
    bloquear(); empilhar(id);
    const largar = registarVoltar(dispensar);
    const tecla = (e) => { if (e.key === 'Escape' && eTopo(id)) dispensar(); };
    document.addEventListener('keydown', tecla);
    return () => { document.removeEventListener('keydown', tecla); largar(dispensou.current); retirar(id); libertar(); };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  return dispensar;
}
