import { ChartNoAxesColumnIncreasing, Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import ThemeToggle from './ThemeToggle';
import ShareButton from './ShareButton';
import { useFavorites } from '../context/FavoritesContext';

function Navbar() {
  const { count } = useFavorites();

  return (
    <nav className="sticky top-0 z-40 bg-th-bg/80 backdrop-blur-md border-b border-th-border">
      <div className="container mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="font-fraunces text-xl font-bold text-th-accent hover:opacity-80 transition-opacity">
          Vinly
        </Link>

        {/* Right section */}
        <div className="flex items-center gap-1">
          {/* Favorites indicator */}
          {count > 0 && (
            <div className="flex items-center justify-center w-11 h-11 relative" title={`${count} favorieten`}>
              <Heart className="w-5 h-5 text-th-accent fill-current" aria-hidden="true" />
              <span className="absolute -top-0.5 -right-0.5 inline-flex items-center justify-center w-4 h-4 rounded-full bg-burgundy-700 text-white text-[10px] font-bold">
                {count}
              </span>
            </div>
          )}

          {/* Analytics link */}
          <Link
            to="/analytics"
            className="flex items-center justify-center w-11 h-11 rounded-full text-th-text-sub hover:text-th-accent hover:bg-th-elevated transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-th-accent"
            aria-label="Statistieken"
            title="Analytics"
          >
            <ChartNoAxesColumnIncreasing className="w-5 h-5" aria-hidden="true" />
          </Link>

          <ShareButton />
          <ThemeToggle />
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
