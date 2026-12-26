'use client';
import { useEffect, useRef } from 'react';
import { registarVoltar } from './voltar';

// Ecrãs inteiros que não usam <Camada> (editores, leitor de QR…): o "voltar" do telemóvel fecha-os.
export function useVoltar(fechar, activo = true) {
  const cb = useRef(fechar); cb.current = fechar;
  useEffect(() => (activo ? registarVoltar(() => cb.current?.()) : undefined), [activo]);
}
