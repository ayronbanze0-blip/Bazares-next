// Reacções do vanilla (js/app.js): as mesmas 7, com os mesmos selos vectoriais.
export const REACTIONS = [
  { value:1, label:'Adoro',    color:'#E1306C', icon:'heart',    emoji:'❤️' },
  { value:2, label:'Like',     color:'#0866FF', icon:'thumbsUp', emoji:'👍' },
  { value:3, label:'Riso',     color:'#F7B125', icon:'laugh',    emoji:'😆' },
  { value:4, label:'Uau',      color:'#F7B125', icon:'wow',      emoji:'😮' },
  { value:5, label:'Triste',   color:'#8E9CB3', icon:'sad',      emoji:'😢' },
  { value:6, label:'Grr',      color:'#E9710F', icon:'angry',    emoji:'😡' },
  { value:7, label:'Aplaudir', color:'#42B72A', icon:'muscle',   emoji:'👏' },
];
export const reacaoPorValor = (v) => REACTIONS.find((r) => r.value === v) || null;

const RX_FACE = '#FFC83D';
const RX_INK = '#4A2C00';
const RX_SVG = {
  1: '<circle cx="16" cy="16" r="16" fill="#E8305F"/><path d="M16 24.2s-7.4-4.5-7.4-9.9a4.2 4.2 0 0 1 7.4-2.7 4.2 4.2 0 0 1 7.4 2.7c0 5.4-7.4 9.9-7.4 9.9z" fill="#fff"/>',
  2: '<circle cx="16" cy="16" r="16" fill="#0A66E8"/><g fill="#fff" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"><path d="M9 14.6h3.2v9H9z"/><path d="M13.6 14.6l3.2-6.2a2 2 0 0 1 3.7 1.1l-.6 3.6h4.2a1.9 1.9 0 0 1 1.9 2.2l-1.1 6.4a2.5 2.5 0 0 1-2.4 2H13.6z"/></g>',
  3: '<circle cx="16" cy="16" r="16" fill="'+RX_FACE+'"/><path d="M8.6 13.4q2.3-2.9 4.6 0M18.8 13.4q2.3-2.9 4.6 0" fill="none" stroke="'+RX_INK+'" stroke-width="1.9" stroke-linecap="round"/><path d="M8.6 18h14.8a7.4 7.4 0 0 1-14.8 0z" fill="'+RX_INK+'"/><path d="M11.4 22.6a5.2 3.4 0 0 1 9.2 0 7.4 7.4 0 0 1-9.2 0z" fill="#E8546A"/>',
  4: '<circle cx="16" cy="16" r="16" fill="'+RX_FACE+'"/><path d="M8.4 9.6q2.6-2 5.2-.4M18.4 9.2q2.6-1.6 5.2.4" fill="none" stroke="'+RX_INK+'" stroke-width="1.7" stroke-linecap="round"/><circle cx="11.5" cy="14" r="2" fill="'+RX_INK+'"/><circle cx="20.5" cy="14" r="2" fill="'+RX_INK+'"/><ellipse cx="16" cy="22" rx="3.1" ry="4" fill="'+RX_INK+'"/>',
  5: '<circle cx="16" cy="16" r="16" fill="'+RX_FACE+'"/><path d="M8.6 13.2l5-2M23.4 13.2l-5-2" fill="none" stroke="'+RX_INK+'" stroke-width="1.7" stroke-linecap="round"/><circle cx="11.5" cy="15.6" r="1.9" fill="'+RX_INK+'"/><circle cx="20.5" cy="15.6" r="1.9" fill="'+RX_INK+'"/><path d="M11 23.4q5-4.6 10 0" fill="none" stroke="'+RX_INK+'" stroke-width="1.9" stroke-linecap="round"/><path d="M22.6 17.6c1.5 2 2.3 3.1 2.3 4.2a2.3 2.3 0 0 1-4.6 0c0-1.1.8-2.2 2.3-4.2z" fill="#3FA9F5"/>',
  6: '<circle cx="16" cy="16" r="16" fill="#E8512B"/><path d="M8.4 10.4l5.6 2.6M23.6 10.4L18 13" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/><circle cx="11.6" cy="16" r="1.9" fill="#fff"/><circle cx="20.4" cy="16" r="1.9" fill="#fff"/><path d="M10.6 23.4q5.4-4.4 10.8 0" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/>',
  7: '<circle cx="16" cy="16" r="16" fill="#1FA55A"/><polygon points="16.00,8.40 18.47,14.20 24.75,14.76 19.99,18.90 21.41,25.04 16.00,21.80 10.59,25.04 12.01,18.90 7.25,14.76 13.53,14.20" fill="#fff" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><path d="M7.4 8.4l1.9 1.9M24.6 8.4l-1.9 1.9" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>',
  // só para as respostas rápidas das histórias (🔥)
  fire: '<circle cx="16" cy="16" r="16" fill="#F26B1D"/><path d="M16.4 6.6c.5 3-1.7 4.4-3.2 6.5-1.4 2-1.9 3.4-1.9 5a4.8 4.8 0 0 0 9.6 0c0-1.7-.7-3-1.7-4.2-.2 1-.7 1.8-1.5 2.2.4-2.9-.2-6.8-1.3-9.5z" fill="#fff"/>'
};
export function selo(chave, tamanho) {
  const corpo = RX_SVG[chave];
  return corpo ? `<svg class="rx-badge" viewBox="0 0 32 32" width="${tamanho}" height="${tamanho}" aria-hidden="true" focusable="false" style="display:block">${corpo}</svg>` : '';
}
