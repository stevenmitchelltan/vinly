import { Wine } from 'lucide-react';

function Footer() {
  return (
    <footer className="bg-th-surface border-t border-th-border mt-16">
      <div className="container mx-auto px-4 py-10">
        <div className="text-center space-y-5">
          <p className="flex items-center justify-center gap-2 text-th-text font-semibold text-lg font-fraunces">
            <Wine className="w-5 h-5" aria-hidden="true" /> Vinly
          </p>
          <p className="text-sm text-th-text-sub max-w-2xl mx-auto leading-relaxed">
            Vinly verzamelt supermarktwijntips op één plek. Onafhankelijk van de genoemde supermarkten.
          </p>
          <div className="pt-6 border-t border-th-border">
            <p className="text-xs text-th-text-dim font-medium">
              © 2026 Vinly
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
