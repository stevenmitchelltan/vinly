import WineTypeIcon from './icons/WineTypeIcon';
import { Heart } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import ImageCarousel from './ImageCarousel';
import { wineTypes } from '../utils/wine';
import WineReview from './WineReview';
import ShareButton from './ShareButton';
import { useFavorites } from '../context/FavoritesContext';
import { SupermarketIcon } from './icons/SupermarketIcons';

function WineCard({ wine, onClick }) {
  const images = wine.image_urls || (wine.image_url ? [wine.image_url] : []);
  const { isFavorite, toggleFavorite } = useFavorites();
  const favorited = isFavorite(wine.id);
  const hasImages = images.length > 0;
  const type = wineTypes[wine.wine_type];
  const source = (wine.influencer_source || '').replace(/_tiktok$/, '');
  const captionRef = useRef(null);
  const [captionTruncated, setCaptionTruncated] = useState(false);

  useEffect(() => {
    const caption = captionRef.current;
    if (!caption) return;
    const measure = () => setCaptionTruncated(caption.scrollHeight > caption.clientHeight + 1);
    const observer = new ResizeObserver(measure);
    observer.observe(caption);
    measure();
    return () => observer.disconnect();
  }, [source, wine.rating]);

  const renderActions = (indicators) => (
    <div className="relative flex items-center h-11 px-2">
      <button
        onClick={(e) => { e.stopPropagation(); toggleFavorite(wine.id); }}
        className="flex items-center justify-center w-11 h-11 -ml-3 rounded-full bg-transparent text-th-text-sub hover:text-th-accent hover:bg-th-elevated transition-colors focus-visible:bg-th-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-th-accent"
        aria-pressed={favorited}
        aria-label={favorited ? 'Verwijder uit favorieten' : 'Voeg toe aan favorieten'}
      >
        {favorited ? (
          <Heart className="w-5 h-5 text-th-accent fill-current" aria-hidden="true" />
        ) : (
          <Heart className="w-5 h-5" aria-hidden="true" />
        )}
      </button>
      {indicators}
      <ShareButton wine={wine} className="ml-auto -mr-3" />
    </div>
  );

  return (
    <div
      className="flex flex-col h-full cursor-pointer"
      onClick={() => onClick?.(wine)}
    >
      <div className="flex items-center justify-between gap-3 mb-3 px-2 text-xs text-th-text-sub">
        <span className="inline-flex items-center gap-2 min-w-0">
          <SupermarketIcon name={wine.supermarket} />
          <span>{wine.supermarket}</span>
        </span>
        {type && (
          <span className="inline-flex items-center gap-1.5 flex-shrink-0">
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: type.color }} aria-hidden="true" />
            {type.label}
          </span>
        )}
      </div>

      {hasImages ? (
        <ImageCarousel
          images={images}
          wineName={wine.name}
          wineType={wine.wine_type}
          bottleImage={wine.bottle_image_url}
          bottlePresentation={wine.bottle_image_presentation}
          bottleLayout="catalogue"
          overlay
          renderFooter={renderActions}
        />
      ) : (
        <>
          <div className="aspect-square rounded-lg bg-th-elevated flex items-center justify-center">
            <WineTypeIcon type={wine.wine_type} className="w-20 h-20 opacity-40" />
          </div>
          {renderActions(null)}
        </>
      )}

      <div className="flex flex-col flex-1 pt-1 px-2">
        <h3 className="font-fraunces font-semibold text-xl text-th-text leading-snug break-words">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onClick?.(wine); }}
            aria-haspopup="dialog"
            className="text-left rounded-sm hover:text-th-accent hover:underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-th-accent"
          >
            {wine.name}
          </button>
        </h3>

        {(wine.rating || source) && (
          <div className="mt-1.5 text-sm leading-relaxed">
            <WineReview wine={wine} captionRef={captionRef} className="line-clamp-2" />
            {captionTruncated && (
              <button
                onClick={(e) => { e.stopPropagation(); onClick?.(wine); }}
                className="text-th-text-sub hover:text-th-text hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-th-accent rounded-sm"
                aria-label={`Lees de volledige recensie van ${wine.name}`}
              >
                meer
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default WineCard;
