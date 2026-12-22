// Resumo dos filtros activos, cada um removível, mais "Limpar tudo" (porta de Bazares.FilterChips, core.js). Não guarda estado: pinta o que recebe.
// filtros: [{ rotulo: 'Maputo', remover: () => … }]
export default function FiltrosActivos({ filtros = [], limparTudo }) {
  if (!filtros.length) return null;
  return (
    <div className="filter-chips" style={{ display: 'flex' }} role="group" aria-label="Filtros activos">
      {filtros.map((f) => <button key={f.rotulo} type="button" className="filter-chip" onClick={f.remover} aria-label={`Remover filtro ${f.rotulo}`}>{f.rotulo}<span aria-hidden="true">×</span></button>)}
      <button type="button" className="filter-chip filter-chip--clear" onClick={limparTudo}>Limpar tudo</button>
    </div>
  );
}
