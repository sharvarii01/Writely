import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  BarChart3,
  Users,
  FileText,
  MessageSquareWarning,
  Tags,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { cn } from '@/utils/helpers';

const adminLinks = [
  { to: '/admin', label: 'Analytics', icon: BarChart3, end: true },
  { to: '/admin/users', label: 'Users', icon: Users, end: false },
  { to: '/admin/posts', label: 'Articles', icon: FileText, end: false },
  { to: '/admin/comments', label: 'Comments', icon: MessageSquareWarning, end: false },
  { to: '/admin/categories', label: 'Categories', icon: Tags, end: false },
];

export function AdminLayout() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <div className="container flex-1 py-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <aside className="lg:col-span-3 xl:col-span-2">
            <div className="sticky top-24 space-y-5">
              <div className="flex items-center gap-2 px-3 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                <ShieldCheck className="h-4 w-4" />
                Admin Console
              </div>
              <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
                {adminLinks.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-primary text-primary-foreground shadow-sm'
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
                Back to Writely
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
