// Versão sem 'use client' para páginas de servidor (lib/session.jsx é cliente).
export const caminhoSeguro = (n, fallback = '/') => (typeof n === 'string' && n.startsWith('/') && !n.startsWith('//') && !n.includes('\\') ? n : fallback);
