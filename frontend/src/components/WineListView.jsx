import WineTypeIcon from './icons/WineTypeIcon';
import { Heart, SearchX } from 'lucide-react';
import BottlePhoto from './BottlePhoto';
import ShareButton from './ShareButton';
import { formatDate } from '../utils/wine';
import { getImageUrl } from '../utils/image';
import { useFavorites } from '../context/FavoritesContext';
import { SupermarketIcon } from './icons/SupermarketIcons';
import { useInView } from '../hooks/useInView';

function WineListView({ wines, loading, onWineClick }) {
  const { isFavorite, toggleFavorite } = useFavorites();

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div key={idx} className="animate-pulse flex items-center gap-4 bg-th-surface rounded-xl border border-th-border p-3">
            <div className="w-12 bg-th-elevated rounded-lg flex-shrink-0" style={{ aspectRatio: '4/5' }} />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-th-elevated rounded w-2/3" />
              <div className="h-3 bg-th-elevated rounded w-1/3" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (wines.length === 0) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="text-center space-y-6 max-w-md bg-th-surface rounded-2xl p-10 animate-scale-in border border-th-border">
          <SearchX className="w-16 h-16 mx-auto text-th-text-dim" aria-hidden="true" />
          <h3 className="text-2xl font-bold text-th-text">Geen wijnen gevonden</h3>
          <p className="text-th-text-dim leading-relaxed">
            Er zijn geen wijnen gevonden met deze filters. Probeer een andere combinatie of kom later terug voor nieuwe aanbevelingen!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {wines.map((wine) => (
        <ListRow
          key={wine.id}
          wine={wine}
          isFavorite={isFavorite}
          toggleFavorite={toggleFavorite}
          onWineClick={onWineClick}
        />
      ))}
    </div>
  );
}

function ListRow({ wine, isFavorite, toggleFavorite, onWineClick }) {
  const [ref, isInView] = useInView({ threshold: 0.1 });
  const firstImage = (wine.image_urls || [])[0] || wine.image_url;
  const favorited = isFavorite(wine.id);

  return (
    <div
      ref={ref}
      className={`transition-all duration-500 ease-out ${isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
    >
      <div
        onClick={() => onWineClick?.(wine)}
        className="flex items-center gap-3 sm:gap-4 bg-th-surface rounded-xl border border-th-border p-3 hover:border-th-border-sub hover:shadow-md transition-all cursor-pointer group"
      >
        {/* Thumbnail */}
        <div className="w-11 sm:w-14 flex-shrink-0 rounded-lg overflow-hidden bg-th-photo isolate" style={{ aspectRatio: '4/5' }}>
          {firstImage === wine.bottle_image_url && firstImage ? (
            <BottlePhoto src={firstImage} alt={wine.name} presentation={wine.bottle_image_presentation} layout="thumbnail" />
          ) : firstImage ? (
            <img
              src={getImageUrl(firstImage)}
              alt={wine.name}
              loading="lazy"
              className="w-full h-full object-cover"
              onError={(e) => { e.target.onerror = null; e.target.style.display = 'none'; }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xl">
              <WineTypeIcon type={wine.wine_type} className="w-6 h-6" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-th-text truncate group-hover:text-th-accent transition-colors">
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onWineClick?.(wine); }}
              aria-haspopup="dialog"
              className="block w-full truncate text-left rounded-sm hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-th-accent"
            >
              {wine.name}
            </button>
          </h3>
          <div className="flex items-center gap-2 mt-1">
            <SupermarketIcon name={wine.supermarket} />
            <span className="text-xs text-th-text-dim">{wine.supermarket}</span>
            <WineTypeIcon type={wine.wine_type} className="w-4 h-4" />
          </div>
        </div>

        {/* Date (hidden on mobile) */}
        <div className="hidden sm:block text-xs text-th-text-dim whitespace-nowrap">
          {formatDate(wine.date_found)}
        </div>

        {/* Favorite */}
        <button
          onClick={(e) => { e.stopPropagation(); toggleFavorite(wine.id); }}
          className="flex items-center justify-center w-11 h-11 rounded-full text-th-text-sub hover:text-th-accent hover:bg-th-elevated transition-colors flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-th-accent"
          aria-pressed={favorited}
          aria-label={favorited ? 'Verwijder uit favorieten' : 'Voeg toe aan favorieten'}
        >
          {favorited ? (
            <Heart className="w-5 h-5 text-th-accent fill-current" aria-hidden="true" />
          ) : (
            <Heart className="w-5 h-5 text-th-text-sub" aria-hidden="true" />
          )}
        </button>
        <ShareButton wine={wine} />
      </div>
    </div>
  );
}

export default WineListView;
