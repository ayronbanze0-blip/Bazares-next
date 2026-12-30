// CSV com BOM (Excel) e protegido contra fórmulas escritas por utilizadores.
export function textoCsv(linhas) {
  const esc = (v) => `"${String(v ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  return '\ufeff' + linhas.map((l) => l.map(esc).join(';')).join('\r\n');
}

export function baixarCsv(nome, linhas) {
  const url = URL.createObjectURL(new Blob([textoCsv(linhas)], { type: 'text/csv;charset=utf-8' }));
  Object.assign(document.createElement('a'), { href: url, download: nome }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
