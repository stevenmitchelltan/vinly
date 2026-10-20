import WineTypeIcon from './icons/WineTypeIcon';

function WineTypeFilter({ selectedType, onTypeChange }) {
  const wineTypes = [
    { value: null, label: 'Alle' },
    { value: 'red', label: 'Rood' },
    { value: 'white', label: 'Wit' },
    { value: 'rose', label: 'Rosé' },
    { value: 'sparkling', label: 'Bubbels' },
  ];

  return (
    <div className="space-y-3">
      <label className="block text-xs font-semibold uppercase tracking-widest text-th-text-dim">
        Type wijn
      </label>
      <div className="flex flex-wrap gap-2.5">
        {wineTypes.map((type) => (
          <button
            key={type.value || 'all'}
            onClick={() => onTypeChange(type.value)}
            className={`filter-button inline-flex items-center gap-2 ${
              selectedType === type.value ? 'filter-button-active' : 'filter-button-inactive'
            }`}
          >
            {type.value !== null && (
              <WineTypeIcon type={type.value} colored={selectedType !== type.value} className="w-4 h-4" />
            )}
            {type.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default WineTypeFilter;
