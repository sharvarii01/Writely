import { Link } from 'react-router-dom';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="border-t border-border bg-card/70 mt-16">
      <div className="container py-12">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <Logo showTagline size="lg" />
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              An editorial publishing platform crafted for thoughtful readers and independent
              writers. Publish without clutter, read without distraction.
            </p>
          </div>
          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Discover
            </h4>
            <ul className="space-y-2 text-sm text-foreground/80">
              <li>
                <Link to="/" className="hover:text-primary transition-colors">
                  Editorial Home
                </Link>
              </li>
              <li>
                <Link to="/explore" className="hover:text-primary transition-colors">
                  Explore Stories
                </Link>
              </li>
              <li>
                <Link to="/explore?sort=trending" className="hover:text-primary transition-colors">
                  Trending Now
                </Link>
              </li>
              <li>
                <Link to="/explore?sort=likes" className="hover:text-primary transition-colors">
                  Most Liked
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Write
            </h4>
            <ul className="space-y-2 text-sm text-foreground/80">
              <li>
                <Link to="/write" className="hover:text-primary transition-colors">
                  New Story
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-primary transition-colors">
                  Writer Dashboard
                </Link>
              </li>
              <li>
                <Link to="/dashboard/bookmarks" className="hover:text-primary transition-colors">
                  Reading List
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-primary transition-colors">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Writely. All rights reserved.</p>
          <p>Built for calm reading and meaningful writing.</p>
        </div>
      </div>
    </footer>
  );
}
