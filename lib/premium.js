// Aviso "Funcionalidade Premium" (showPremiumUpsell). `request()` dispara-o quando uma acção é recusada por ser Premium.
export const pedePremium = (e) => { const m = e?.message || ''; return m.includes('Premium') && m.includes('exclusiv'); };
export const mostrarPremium = (mensagem) => { if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('sokofy:premium', { detail: mensagem || '' })); };
