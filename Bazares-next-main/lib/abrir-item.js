'use client';
import { useEffect, useRef } from 'react';

// Vindo de um cartão do feed (?abrir=id): quando os dados chegam, abre esse item uma única vez e limpa o endereço.
// Lê window.location em vez de useSearchParams para a página continuar a ser pré-gerada sem <Suspense>.
export function useAbrirItem(lista, abrir) {
  const feito = useRef(false);
  useEffect(() => {
    if (feito.current || !lista) return;
    feito.current = true;
    const id = new URLSearchParams(window.location.search).get('abrir');
    if (!id) return;
    window.history.replaceState(window.history.state, '', window.location.pathname);
    const item = lista.find((x) => String(x.id) === id);
    if (item) abrir(item);
  }, [lista, abrir]);
}
