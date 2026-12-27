'use client';
import { useEffect } from 'react';
import { log } from '@/lib/log';

// Regista erros globais que nenhuma fronteira apanha (eventos, promessas) e mudanças de rede. Não renderiza nada.
export default function SistemaInit() {
  useEffect(() => {
    const erro = (e) => log.error('janela.erro', { erro: e.error || new Error(e.message), ficheiro: e.filename, linha: e.lineno });
    const promessa = (e) => { const r = e.reason; if (r && r.networkError) return log.warn('rede.falha', { mensagem: r.message }); log.error('promessa.rejeitada', { erro: r instanceof Error ? r : new Error(String(r?.message || r)) }); };
    const online = () => log.info('rede.online'), offline = () => log.warn('rede.offline');
    addEventListener('error', erro); addEventListener('unhandledrejection', promessa); addEventListener('online', online); addEventListener('offline', offline);
    return () => { removeEventListener('error', erro); removeEventListener('unhandledrejection', promessa); removeEventListener('online', online); removeEventListener('offline', offline); };
  }, []);
  return null;
}
