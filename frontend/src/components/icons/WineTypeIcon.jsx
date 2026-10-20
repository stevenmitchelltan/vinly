import { Sparkles, Wine } from 'lucide-react';
import { wineTypes } from '../../utils/wine';

function WineTypeIcon({ type, className = 'w-5 h-5', colored = true }) {
  const Icon = type === 'sparkling' ? Sparkles : Wine;
  return <Icon className={className} style={colored ? { color: wineTypes[type]?.color } : undefined} aria-hidden="true" />;
}

export default WineTypeIcon;
