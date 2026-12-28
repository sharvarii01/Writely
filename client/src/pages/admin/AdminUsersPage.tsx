import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShieldOff, ShieldCheck } from 'lucide-react';
import { adminService } from '@/services/endpoints';
import type { User, Pagination } from '@/types';
import { useAuthStore } from '@/store/authStore';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PaginationControls } from '@/components/common/PaginationControls';
import { useDebounce } from '@/hooks/useDebounce';
import { formatDate, getApiErrorMessage } from '@/utils/helpers';
import { toast } from 'sonner';

export function AdminUsersPage() {
  const { user: currentAdmin } = useAuthStore();
  const [users, setUsers] = useState<User[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 15, total: 0, pages: 1 });
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await adminService.getUsers({
        q: debouncedSearch || undefined,
        status: statusFilter || undefined,
        page,
        limit: 15,
      });
      setUsers(res.users);
      setPagination(res.pagination);
    } catch {
      toast.error('Could not load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [debouncedSearch, statusFilter, page]);

  const toggleStatus = async (u: User) => {
    const nextStatus = u.status === 'active' ? 'suspended' : 'active';
    try {
      const res = await adminService.updateUserStatus(u._id, nextStatus);
      setUsers((prev) =>
        prev.map((item) => (item._id === u._id ? { ...item, status: nextStatus } : item))
      );
      toast.success(res.message);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h1 className="font-serif text-3xl font-semibold">User Management</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Inspect registered readers and writers, or suspend and reactivate accounts.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, username, or email..."
            className="h-10 w-full rounded-md border border-input bg-card pl-9 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/25"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-secondary/45 text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">User</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Posts</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Joined</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                  Loading users...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                  No users found.
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u._id} className="hover:bg-secondary/20 transition-colors">
                  <td className="px-4 py-3.5">
                    <Link to={`/authors/${u.username}`} className="flex items-center gap-3 group">
                      <UserAvatar src={u.profileImage} name={u.name} className="h-8 w-8" />
                      <div>
                        <p className="font-medium text-foreground group-hover:text-primary">
                          {u.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          @{u.username} · {u.email}
                        </p>
                      </div>
                    </Link>
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge variant={u.role === 'admin' ? 'default' : 'outline'}>{u.role}</Badge>
                  </td>
                  <td className="px-4 py-3.5 text-muted-foreground">{u.postsCount ?? 0}</td>
                  <td className="px-4 py-3.5">
                    <Badge variant={u.status === 'active' ? 'success' : 'destructive'}>
                      {u.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted-foreground">
                    {formatDate(u.createdAt)}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    {currentAdmin?._id !== u._id ? (
                      <Button
                        variant={u.status === 'active' ? 'outline' : 'default'}
                        size="sm"
                        onClick={() => toggleStatus(u)}
                        className="gap-1.5"
                      >
                        {u.status === 'active' ? (
                          <>
                            <ShieldOff className="h-3.5 w-3.5" />
                            Suspend
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Reactivate
                          </>
                        )}
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">You</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <PaginationControls pagination={pagination} onPageChange={setPage} />
    </div>
  );
}
