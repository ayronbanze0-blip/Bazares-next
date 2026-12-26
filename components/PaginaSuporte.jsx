'use client';

// Abre e fecha as perguntas frequentes (toggleFaq do support.html).
function alternar(e) {
  if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
  const item = e.target.closest('.hm-faq');
  if (!item) return;
  e.preventDefault();
  const aberto = item.querySelector('.faq-body').classList.toggle('open');
  item.querySelector('.faq-ico').textContent = aberto ? '−' : '+';
}

export default function PaginaSuporte({ html }) {
  return <div onClick={alternar} onKeyDown={alternar} dangerouslySetInnerHTML={{ __html: html }} />;
}
