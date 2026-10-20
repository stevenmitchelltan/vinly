import { LayoutGrid, List } from 'lucide-react';
function ViewModeToggle({ value, onChange, compact = false }) {
  return (
    <div className="inline-flex rounded-lg border border-th-border-sub overflow-hidden" role="group" aria-label="Weergave">
      {['grid', 'list'].map((mode) => (
        <button
          key={mode}
          onClick={() => onChange(mode)}
          aria-label={mode === 'grid' ? 'Rasterweergave' : 'Lijstweergave'}
          aria-pressed={value === mode}
          className={`flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-th-accent ${compact ? 'p-1.5' : 'px-3 min-h-11'} ${value === mode ? 'bg-th-elevated text-th-text' : 'text-th-text-dim hover:text-th-text'}`}
        >
          {mode === 'grid' ? <LayoutGrid className="w-4 h-4" aria-hidden="true" /> : <List className="w-4 h-4" aria-hidden="true" />}
          {!compact && (mode === 'grid' ? 'Raster' : 'Lijst')}
        </button>
      ))}
    </div>
  );
}

export default ViewModeToggle;
