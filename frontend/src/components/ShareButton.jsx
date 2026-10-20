import { Share, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getShareData, shareContent } from '../utils/share';

function ShareDialog({ data, onClose, onCopied, triggerRef }) {
  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const [copyFailed, setCopyFailed] = useState(false);
  const titleId = useId();
  const hintId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      triggerRef.current?.focus();
    };
  }, [triggerRef]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(data.url);
      onCopied();
      onClose();
    } catch {
      setCopyFailed(true);
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  };

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={hintId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key !== 'Tab') return;
        const controls = Array.from(dialogRef.current.querySelectorAll('button, input'));
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }}
      onClick={(event) => {
        event.stopPropagation();
        if (event.target === event.currentTarget) onClose();
      }}
      className="w-[calc(100%-2rem)] max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto p-0 rounded-2xl border border-th-border bg-th-surface text-th-text shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4 mb-3">
          <h2 id={titleId} className="text-2xl leading-snug">{data.title === 'Vinly' ? 'Deel Vinly' : 'Deel deze wijn'}</h2>
          <button type="button" onClick={onClose} aria-label="Delen sluiten" className="flex items-center justify-center w-11 h-11 -mt-2 -mr-2 shrink-0 rounded-full text-th-text-sub hover:bg-th-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-th-accent">
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        <p id={hintId} className="text-sm text-th-text-sub mb-5">{data.text}</p>
        <label htmlFor={`${titleId}-link`} className="block text-xs font-medium text-th-text-sub mb-2">Link</label>
        <input ref={inputRef} id={`${titleId}-link`} type="url" readOnly value={data.url} onFocus={(event) => event.target.select()} className="w-full min-h-11 rounded-lg border border-th-border-sub bg-th-elevated/60 px-3 text-base text-th-text-sub focus:outline-none focus:ring-2 focus:ring-th-accent" />
        {copyFailed && <p role="alert" className="text-sm text-th-text-sub mt-3">Automatisch kopiëren lukt niet. Selecteer en kopieer de link hierboven.</p>}
        <button autoFocus type="button" onClick={copyLink} className="mt-4 w-full min-h-11 rounded-lg bg-burgundy-700 text-white text-sm font-medium hover:bg-burgundy-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-th-accent focus-visible:ring-offset-2 focus-visible:ring-offset-th-surface">Kopieer link</button>
      </div>
    </dialog>,
    document.body,
  );
}

function ShareButton({ wine, label, className = '' }) {
  const buttonRef = useRef(null);
  const [showFallback, setShowFallback] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);
  const data = getShareData(wine);
  const accessibleLabel = wine ? `Deel ${wine.name}` : 'Deel Vinly';

  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setCopied(false), 3000);
    return () => clearTimeout(timeout);
  }, [copied]);

  const share = async (event) => {
    event.stopPropagation();
    setSharing(true);
    const result = await shareContent(data);
    setSharing(false);
    if (result === 'fallback') setShowFallback(true);
  };

  return (
    <>
      <button ref={buttonRef} type="button" onClick={share} disabled={sharing} aria-label={accessibleLabel} title={accessibleLabel} className={`inline-flex items-center justify-center gap-2 min-w-11 min-h-11 shrink-0 rounded-full text-th-text-sub hover:text-th-accent hover:bg-th-elevated transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-th-accent disabled:opacity-50 ${className}`}>
        <Share className="w-5 h-5" aria-hidden="true" />
        {label && <span className="text-sm font-medium whitespace-nowrap">{label}</span>}
      </button>
      {showFallback && <ShareDialog data={data} triggerRef={buttonRef} onClose={() => setShowFallback(false)} onCopied={() => setCopied(true)} />}
      {createPortal(<div role="status" aria-live="polite" className={copied ? 'fixed bottom-6 left-1/2 -translate-x-1/2 z-[80] rounded-full border border-th-border bg-th-surface shadow-lg px-5 py-3 text-sm font-medium text-th-text whitespace-nowrap pointer-events-none' : 'sr-only'}>{copied ? 'Link gekopieerd' : ''}</div>, document.body)}
    </>
  );
}

export default ShareButton;
