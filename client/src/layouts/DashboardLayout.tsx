import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  FileEdit,
  Bookmark,
  Settings,
  PenSquare,
  ArrowLeft,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/helpers';

const navItems = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/posts', label: 'My Posts', icon: FileText, end: false },
  { to: '/dashboard/drafts', label: 'Drafts', icon: FileEdit, end: false },
  { to: '/dashboard/bookmarks', label: 'Bookmarks', icon: Bookmark, end: false },
  { to: '/dashboard/settings', label: 'Profile Settings', icon: Settings, end: false },
];

export function DashboardLayout() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <div className="container flex-1 py-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <aside className="lg:col-span-3 xl:col-span-2">
            <div className="sticky top-24 space-y-6">
              <Button asChild className="w-full gap-2">
                <Link to="/write">
                  <PenSquare className="h-4 w-4" />
                  New Article
                </Link>
              </Button>
              <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
                {navItems.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-primary/10 text-primary'
                          : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {label}
                  </NavLink>
                ))}
              </nav>
              <Link
                to="/"
                className="hidden lg:inline-flex items-center gap-1.5 px-3 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to reader view
              </Link>
            </div>
          </aside>
          <main className="lg:col-span-9 xl:col-span-10 min-w-0">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
