'use client';
import { useEffect } from 'react';

// Substitui os selectores do sistema (listas, datas, horas) e os balões de validação.
// O campo original fica no formulário: recebe o valor e dispara input/change para o React.
const SEL = 'select:not([multiple]), input[type="date"], input[type="datetime-local"], input[type="time"], input[type="month"]';
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const z = (n) => String(n).padStart(2, '0');
const el = (tag, props = {}, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos); return e; };
const botao = (texto, fn, props = {}) => el('button', { type: 'button', textContent: texto, onclick: fn, ...props });

function gravar(campo, valor) {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(campo), 'value').set.call(campo, valor);
  campo.dispatchEvent(new Event('input', { bubbles: true }));
  campo.dispatchEvent(new Event('change', { bubbles: true }));
}

function abrir(campo) {
  if (campo.disabled || campo.readOnly || document.querySelector('dialog.sn')) return;
  const titulo = campo.labels?.[0]?.firstChild?.textContent?.trim() || campo.getAttribute('aria-label') || 'Escolher';
  const corpo = el('div', { className: 'sn-corpo' });
  const d = el('dialog', { className: 'sn' }, el('div', { className: 'sn-topo' }, el('b', { textContent: titulo }), botao('Fechar', () => d.close())), corpo);
  d.onclose = () => d.remove();
  d.onclick = (e) => { if (e.target === d) d.close(); };
  const escolher = (v) => { gravar(campo, v); d.close(); };

  if (campo.tagName === 'SELECT') {
    [...campo.options].forEach((o) => corpo.append(botao(o.text, () => escolher(o.value), { className: `sn-op${o.selected ? ' on' : ''}`, disabled: o.disabled })));
  } else calendario(campo, corpo, escolher, campo.type);
  document.body.append(d);
  d.showModal();
}

function calendario(campo, corpo, escolher, tipo) {
  const hoje = new Date();
  const [data = '', hora = ''] = tipo === 'time' ? ['', campo.value] : campo.value.split('T');
  const base = data ? new Date(`${data.slice(0, 7)}-01T00:00`) : hoje;
  let ano = base.getFullYear(), mes = base.getMonth(), dia = data.slice(0, 10);
  let h = Number(hora.slice(0, 2) || 9), m = Number(hora.slice(3, 5) || 0);
  const fora = (v) => (campo.min && v < campo.min.slice(0, v.length)) || (campo.max && v > campo.max.slice(0, v.length));
  const passo = (n) => { const x = new Date(ano, mes + n, 1); ano = x.getFullYear(); mes = x.getMonth(); desenhar(); };
  const rodinha = (rotulo, valor, max, salto, mudar) => el('div', { className: 'sn-linha' }, el('span', { textContent: rotulo }),
    botao('−', () => { mudar((valor - salto + max) % max); desenhar(); }), el('b', { textContent: z(valor) }), botao('+', () => { mudar((valor + salto) % max); desenhar(); }));
  function desenhar() {
    corpo.replaceChildren();
    if (tipo !== 'time') {
      corpo.append(el('div', { className: 'sn-linha' }, botao('«', () => passo(-12), { ariaLabel: 'Ano anterior' }), botao('‹', () => passo(-1), { ariaLabel: 'Mês anterior' }),
        el('b', { textContent: `${MESES[mes]} ${ano}` }), botao('›', () => passo(1), { ariaLabel: 'Mês seguinte' }), botao('»', () => passo(12), { ariaLabel: 'Ano seguinte' })));
      if (tipo === 'month') { const v = `${ano}-${z(mes + 1)}`; corpo.append(botao('Escolher este mês', () => escolher(v), { className: 'sn-ok', disabled: fora(v) })); return; }
      const grelha = el('div', { className: 'sn-grelha' }, ...['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((t) => el('span', { textContent: t })));
      for (let i = 0; i < new Date(ano, mes, 1).getDay(); i++) grelha.append(el('span'));
      for (let n = 1; n <= new Date(ano, mes + 1, 0).getDate(); n++) {
        const v = `${ano}-${z(mes + 1)}-${z(n)}`;
        grelha.append(botao(n, () => { if (tipo === 'date') return escolher(v); dia = v; desenhar(); }, { className: v === dia ? 'on' : '', disabled: fora(v) }));
      }
      corpo.append(grelha);
    }
    if (tipo !== 'date') {
      corpo.append(rodinha('Hora', h, 24, 1, (v) => { h = v; }), rodinha('Minutos', m, 60, 5, (v) => { m = v; }),
        botao('Confirmar', () => escolher(tipo === 'time' ? `${z(h)}:${z(m)}` : `${dia}T${z(h)}:${z(m)}`), { className: 'sn-ok', disabled: tipo !== 'time' && !dia }));
    }
    if (!campo.required && campo.value) corpo.append(botao('Limpar', () => escolher('')));
  }
  desenhar();
}

export default function SemNativos() {
  useEffect(() => {
    let y = 0;
    const alertaNativo = window.alert;
    window.alert = (msg) => {
      const d = el('dialog', { className: 'sn' }, el('p', { textContent: String(msg) }), botao('Entendi', () => d.close(), { className: 'sn-ok' }));
      d.onclose = () => d.remove(); document.body.append(d); d.showModal();
    };
    const alvo = (e) => e.target.closest?.(SEL);
    const travar = (e) => { if (alvo(e)) e.preventDefault(); };
    const inicio = (e) => { y = e.touches[0].clientY; };
    const toque = (e) => { const c = alvo(e); if (c && Math.abs(e.changedTouches[0].clientY - y) < 10) { e.preventDefault(); abrir(c); } };
    const clique = (e) => { const c = alvo(e); if (c) { e.preventDefault(); abrir(c); } };
    const tecla = (e) => { if (alvo(e) && ['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); abrir(alvo(e)); } };
    const invalido = (e) => {
      e.preventDefault();
      const c = e.target; c.parentElement.querySelector(':scope > .sn-erro')?.remove();
      const msg = c.validity.valueMissing ? 'Preencha este campo.' : 'Verifique o valor deste campo.';
      const p = el('small', { className: 'sn-erro', textContent: msg }); p.setAttribute('role', 'alert'); c.after(p);
      c.addEventListener('input', () => p.remove(), { once: true });
      if (c.form?.querySelector(':invalid') === c) { c.scrollIntoView({ block: 'center' }); c.focus(); }
    };
    const liga = [['mousedown', travar], ['click', clique], ['keydown', tecla], ['touchstart', inicio], ['touchend', toque], ['invalid', invalido]];
    liga.forEach(([n, f]) => document.addEventListener(n, f, { capture: true, passive: false }));
    return () => { window.alert = alertaNativo; liga.forEach(([n, f]) => document.removeEventListener(n, f, { capture: true })); };
  }, []);
  return null;
}
