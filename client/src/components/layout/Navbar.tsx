import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  PenSquare,
  Search,
  LayoutDashboard,
  Bookmark,
  FileText,
  Settings,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  User as UserIcon,
} from 'lucide-react';
import { Logo } from './Logo';
import { Button } from '@/components/ui/button';
import { UserAvatar } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuthStore } from '@/store/authStore';
import { toast } from 'sonner';

export function Navbar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/explore?q=${encodeURIComponent(trimmed)}` : '/explore');
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out of Writely.');
    navigate('/');
  };

  const isActive = (path: string) =>
    location.pathname === path ? 'text-foreground font-medium' : 'text-muted-foreground hover:text-foreground';

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-md">
      <div className="container flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-7">
          <Logo />
          <nav className="hidden md:flex items-center gap-6 text-sm">
            <Link to="/" className={isActive('/')}>
              Home
            </Link>
            <Link to="/explore" className={isActive('/explore')}>
              Explore
            </Link>
            {user && (
              <Link to="/dashboard" className={isActive('/dashboard')}>
                Dashboard
              </Link>
            )}
            {user?.role === 'admin' && (
              <Link to="/admin" className={isActive('/admin')}>
                Admin
              </Link>
            )}
          </nav>
        </div>

        <form onSubmit={handleSearch} className="hidden lg:flex items-center relative w-72">
          <Search className="absolute left-3 h-4 w-4 text-muted-foreground pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search stories, authors..."
            className="h-9 w-full rounded-full border border-border bg-card pl-9 pr-4 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
          />
        </form>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <Button variant="ghost" size="sm" asChild className="gap-1.5 text-muted-foreground hover:text-primary">
                <Link to="/write">
                  <PenSquare className="h-4 w-4" />
                  Write
                </Link>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="rounded-full focus:outline-none focus:ring-2 focus:ring-ring"
                    aria-label="Account menu"
                  >
                    <UserAvatar src={user.profileImage} name={user.name} className="h-9 w-9" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-0.5">
                      <p className="text-sm font-medium text-foreground">{user.name}</p>
                      <p className="text-xs text-muted-foreground">@{user.username}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate(`/authors/${user.username}`)}>
                    <UserIcon className="h-4 w-4" />
                    Public Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/dashboard')}>
                    <LayoutDashboard className="h-4 w-4" />
                    Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/dashboard/posts')}>
                    <FileText className="h-4 w-4" />
                    My Posts
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/dashboard/bookmarks')}>
                    <Bookmark className="h-4 w-4" />
                    Bookmarks
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/dashboard/settings')}>
                    <Settings className="h-4 w-4" />
                    Settings
                  </DropdownMenuItem>
                  {user.role === 'admin' && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => navigate('/admin')}>
                        <ShieldCheck className="h-4 w-4 text-primary" />
                        Admin Panel
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive">
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/login">Sign in</Link>
              </Button>
              <Button size="sm" asChild className="rounded-full px-5">
                <Link to="/register">Start writing</Link>
              </Button>
            </>
          )}
        </div>

        <button
          className="md:hidden rounded-md p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-card px-5 py-4 space-y-4">
          <form onSubmit={handleSearch} className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search stories..."
              className="h-9 w-full rounded-full border border-border bg-background pl-9 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/25"
            />
          </form>
          <nav className="flex flex-col space-y-2 text-sm">
            <Link to="/" onClick={() => setMobileOpen(false)} className="py-1.5 font-medium">
              Home
            </Link>
            <Link to="/explore" onClick={() => setMobileOpen(false)} className="py-1.5 font-medium">
              Explore
            </Link>
            {user ? (
              <>
                <Link to="/write" onClick={() => setMobileOpen(false)} className="py-1.5 font-medium text-primary">
                  Write a story
                </Link>
                <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="py-1.5">
                  Dashboard
                </Link>
                <Link to="/dashboard/bookmarks" onClick={() => setMobileOpen(false)} className="py-1.5">
                  Bookmarks
                </Link>
                <Link to="/dashboard/settings" onClick={() => setMobileOpen(false)} className="py-1.5">
                  Settings
                </Link>
                {user.role === 'admin' && (
                  <Link to="/admin" onClick={() => setMobileOpen(false)} className="py-1.5 font-medium text-primary">
                    Admin Panel
                  </Link>
                )}
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    handleLogout();
                  }}
                  className="py-1.5 text-left text-destructive"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-2">
                <Button variant="outline" size="sm" asChild className="flex-1">
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    Sign in
                  </Link>
                </Button>
                <Button size="sm" asChild className="flex-1">
                  <Link to="/register" onClick={() => setMobileOpen(false)}>
                    Start writing
                  </Link>
                </Button>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
