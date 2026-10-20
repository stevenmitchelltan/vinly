import { ArrowRight, Heart, X } from 'lucide-react';
import { useEffect, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import ImageCarousel from './ImageCarousel';
import { wineTypes, formatDate } from '../utils/wine';
import WineReview from './WineReview';
import ShareButton from './ShareButton';
import { useFavorites } from '../context/FavoritesContext';
import { SupermarketIcon } from './icons/SupermarketIcons';

const PEEK_VH = 50; // how far down the sheet is in peek mode (dvh)

function WineDetailModal({ wine, onClose }) {
  const { isFavorite, toggleFavorite } = useFavorites();

  if (!wine) return null;

  const images = wine.image_urls || (wine.image_url ? [wine.image_url] : []);
  const favorited = isFavorite(wine.id);
  const type = wineTypes[wine.wine_type];
  const postUrl = (wine.post_url || '').split('#')[0];
  const dialogRef = useRef(null);
  const metadata = (
    <div className="flex items-center gap-4 flex-1 min-w-0 text-xs text-th-text-sub">
      <span className="inline-flex items-center gap-2 min-w-0">
        <SupermarketIcon name={wine.supermarket} />
        <span className="truncate">{wine.supermarket}</span>
      </span>
      {type && (
        <span className="inline-flex items-center gap-1.5 shrink-0">
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: type.color }} aria-hidden="true" />
          {type.label}
        </span>
      )}
    </div>
  );

  // Desktop: click-outside tracking
  const mouseDownTarget = useRef(null);

  // Mobile bottom sheet
  const [sheetMounted, setSheetMounted] = useState(false);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [sheetDragPx, setSheetDragPx] = useState(0);
  const [isDraggingSheet, setIsDraggingSheet] = useState(false);
  const sheetTouchStartY = useRef(null);
  const dismissed = useRef(false);

  // Animate sheet in after mount
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(() => setSheetMounted(true));
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  // Body scroll lock + Escape
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const previousFocus = document.activeElement;
    const visibleControls = () => Array.from(dialogRef.current?.querySelectorAll('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])') || [])
      .filter(el => el.getClientRects().length > 0 && !el.disabled);
    const closeButton = Array.from(dialogRef.current?.querySelectorAll('button[aria-label="Sluiten"]') || [])
      .find(el => el.getClientRects().length > 0);
    closeButton?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab') return;
      const controls = visibleControls();
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (!first) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
      previousFocus?.focus();
    };
  }, [onClose]);

  // Sheet drag handlers (on the drag handle zone)
  const onDragStart = useCallback((e) => {
    sheetTouchStartY.current = e.touches[0].clientY;
    setIsDraggingSheet(true);
  }, []);

  const onDragMove = useCallback((e) => {
    if (sheetTouchStartY.current === null) return;
    setSheetDragPx(e.touches[0].clientY - sheetTouchStartY.current);
  }, []);

  const onDragEnd = useCallback(() => {
    if (sheetTouchStartY.current === null) return;

    if (sheetExpanded) {
      // Expanded → drag down to collapse
      if (sheetDragPx > 80) setSheetExpanded(false);
    } else {
      // Peek → drag up to expand, drag down to dismiss
      if (sheetDragPx < -50) {
        setSheetExpanded(true);
      } else if (sheetDragPx > 100 && !dismissed.current) {
        dismissed.current = true;
        onClose();
        return;
      }
    }

    setSheetDragPx(0);
    sheetTouchStartY.current = null;
    setIsDraggingSheet(false);
  }, [sheetExpanded, sheetDragPx, onClose]);

  // Sheet position
  const sheetTranslateVh = sheetMounted ? (sheetExpanded ? 0 : PEEK_VH) : 100;
  const sheetTransform = sheetDragPx !== 0
    ? `translateY(calc(${sheetTranslateVh}dvh + ${sheetDragPx}px))`
    : `translateY(${sheetTranslateVh}dvh)`;

  // Shared heart SVGs
  const heartFilled = (cls) => (
    <Heart className={cls} fill="currentColor" aria-hidden="true" />
  );
  const heartOutline = (cls) => (
    <Heart className={cls} aria-hidden="true" />
  );

  return createPortal(
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={wine.name} className="fixed inset-0 z-50">

      {/* ===== MOBILE: full-screen image + bottom sheet ===== */}
      <div className="md:hidden absolute inset-0 bg-black">
        {/* Full-screen image */}
        <div className="absolute inset-0">
          <ImageCarousel images={images} wineName={wine.name} wineType={wine.wine_type} bottleImage={wine.bottle_image_url} bottlePresentation={wine.bottle_image_presentation} bottleLayout="mobile" overlay counterPill hideIndicators />
        </div>

        {/* Close button on image */}
        <button
          className="absolute top-4 right-4 z-20 p-2.5 rounded-full bg-black/40 backdrop-blur-md text-white/80 active:scale-95 transition-transform"
          onClick={onClose}
          aria-label="Sluiten"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* Favorite button on image */}
        <button
          className="absolute top-4 left-4 z-20 p-2.5 rounded-full bg-black/40 backdrop-blur-md active:scale-110 transition-transform"
          onClick={() => toggleFavorite(wine.id)}
          aria-pressed={favorited}
          aria-label={favorited ? 'Verwijder uit favorieten' : 'Voeg toe aan favorieten'}
        >
          {favorited
            ? heartFilled('w-5 h-5 text-th-accent fill-current')
            : heartOutline('w-5 h-5 text-white/80')
          }
        </button>

        {/* Bottom sheet */}
        <div
          className="absolute inset-x-0 bottom-0 bg-th-surface rounded-t-2xl"
          style={{
            height: '85dvh',
            transform: sheetTransform,
            transition: isDraggingSheet ? 'none' : 'transform 0.4s cubic-bezier(0.32,0.72,0,1)',
            boxShadow: '0 -8px 30px rgba(0,0,0,0.25)',
          }}
        >
          {/* Drag handle zone */}
          <div
            className="touch-none cursor-grab active:cursor-grabbing"
            onTouchStart={onDragStart}
            onTouchMove={onDragMove}
            onTouchEnd={onDragEnd}
          >
            <button
              onClick={() => setSheetExpanded(!sheetExpanded)}
              aria-expanded={sheetExpanded}
              aria-label={sheetExpanded ? 'Toon minder wijninformatie' : 'Toon alle wijninformatie'}
              className="flex justify-center items-center w-full h-11 rounded-t-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-th-accent"
            >
              <span className="w-10 h-1 rounded-full bg-th-border-sub" />
            </button>
          </div>

          {/* Sheet content */}
          <div
            className={`px-5 pb-10 space-y-3 ${sheetExpanded ? 'overflow-y-auto' : 'overflow-hidden'}`}
            style={{ height: 'calc(100% - 2.75rem)' }}
          >
            <div className="flex items-center gap-3">
              {metadata}
              <ShareButton wine={wine} className="-mr-2" />
            </div>

            {/* Wine name */}
            <h2 className="font-fraunces text-xl font-semibold text-th-text leading-snug">
              {wine.name}
            </h2>

            <WineReview wine={wine} className="text-sm" />

            {/* Description */}
            {wine.description && (
              <p className="text-sm text-th-text-sub leading-relaxed">
                {wine.description}
              </p>
            )}

            <div className="flex items-center justify-between gap-4 pt-3 border-t border-th-border">
              <p className="text-xs text-th-text-dim">Gevonden op {formatDate(wine.date_found)}</p>
              {postUrl && (
                <a href={postUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 text-xs text-th-accent hover:underline underline-offset-2 font-medium rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-th-accent">
                  Originele post <ArrowRight className="inline-block w-4 h-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ===== DESKTOP: side-by-side modal ===== */}
      <div
        className="hidden md:flex fixed inset-0 items-center justify-center bg-black/60 backdrop-blur-sm py-6 px-4"
        onMouseDown={(e) => { mouseDownTarget.current = e.target; }}
        onClick={(e) => { if (e.target === e.currentTarget && mouseDownTarget.current === e.currentTarget) onClose(); }}
      >
        <div className="w-full max-w-4xl max-h-[90vh] bg-th-surface rounded-2xl overflow-hidden border border-th-border shadow-2xl animate-scale-in">
          <div className="flex flex-row max-h-[90vh]">
            {/* Image — left */}
            <div className="relative w-[45%] flex-shrink-0 overflow-hidden">
              <ImageCarousel images={images} wineName={wine.name} wineType={wine.wine_type} bottleImage={wine.bottle_image_url} bottlePresentation={wine.bottle_image_presentation} overlay />
            </div>

            {/* Content — right */}
            <div className="flex-1 overflow-y-auto p-8 space-y-5">
              {/* Header */}
              <div className="flex items-center gap-2">
                {metadata}
                <button
                  onClick={() => toggleFavorite(wine.id)}
                  aria-pressed={favorited}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all active:scale-110 border border-th-border-sub hover:bg-th-elevated/60 flex-shrink-0"
                >
                  {favorited
                    ? heartFilled('w-5 h-5 text-th-accent fill-current')
                    : heartOutline('w-5 h-5 text-th-text-dim')
                  }
                  <span className="text-th-text-sub">{favorited ? 'Opgeslagen' : 'Bewaren'}</span>
                </button>
                <button
                  onClick={onClose}
                  className="p-2 rounded-lg hover:bg-th-elevated text-th-text-dim hover:text-th-text transition-colors flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-th-accent"
                  aria-label="Sluiten"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <h2 className="font-fraunces text-3xl font-semibold text-th-text leading-snug">{wine.name}</h2>

              <ShareButton wine={wine} label="Deel deze wijn" className="px-3 -ml-3" />

              <WineReview wine={wine} className="text-base" />

              {wine.description && (
                <p className="text-th-text-sub leading-relaxed">{wine.description}</p>
              )}

              <div className="flex items-center justify-between gap-4 pt-4 border-t border-th-border">
                <div>
                  <p className="text-xs text-th-text-dim mb-1">Gevonden op</p>
                  <p className="text-sm text-th-text-sub">{formatDate(wine.date_found)}</p>
                </div>
                {postUrl && (
                  <a href={postUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-th-accent hover:underline underline-offset-2 font-medium rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-th-accent">
                    Bekijk originele post <ArrowRight className="inline-block w-4 h-4" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>,
    document.body
  );
}

export default WineDetailModal;
