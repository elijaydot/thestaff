import { useAdminData } from '@/hooks/useAdminData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { format, formatDistanceToNow } from 'date-fns';
import { Input } from '@/components/ui/input';
import { useEffect, useMemo, useState } from 'react';
import { Search, Shield, ShieldCheck, User, Filter, Rows3, LayoutGrid, ChevronLeft, ChevronRight } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const ROLE_CONFIG = {
  admin: { label: 'Admin', icon: ShieldCheck, className: 'bg-destructive/10 text-destructive border-destructive/20' },
  moderator: { label: 'Moderator', icon: Shield, className: 'bg-accent/10 text-accent border-accent/20' },
  user: { label: 'User', icon: User, className: 'bg-muted text-muted-foreground border-border' },
} as const;

type AppRole = 'admin' | 'moderator' | 'user';
type SortField = 'created_at' | 'entry_count' | 'last_entry_date';

export function AdminUsers() {
  const { users, loading, refetch } = useAdminData();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortField>('created_at');
  const [updatingRole, setUpdatingRole] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const { toast } = useToast();

  const filtered = useMemo(() => {
    const result = users.filter(u =>
      (u.display_name || '').toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
    );

    const byRole = roleFilter !== 'all'
      ? result.filter(u => (u.user_role || 'user') === roleFilter)
      : result;

    byRole.sort((a, b) => {
      if (sortBy === 'entry_count') return b.entry_count - a.entry_count;
      if (sortBy === 'last_entry_date') {
        if (!a.last_entry_date) return 1;
        if (!b.last_entry_date) return -1;
        return new Date(b.last_entry_date).getTime() - new Date(a.last_entry_date).getTime();
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    return byRole;
  }, [users, search, roleFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pagedUsers = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, roleFilter, sortBy, pageSize]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const handleRoleChange = async (userId: string, newRole: AppRole) => {
    setUpdatingRole(userId);
    try {
      await supabase.from('user_roles').delete().eq('user_id', userId);
      if (newRole !== 'user') {
        const { error } = await supabase.from('user_roles').insert({ user_id: userId, role: newRole });
        if (error) throw error;
      }
      toast({ title: `Role updated to ${newRole}` });
      refetch();
    } catch (err: unknown) {
      const description = err instanceof Error ? err.message : 'Please try again.';
      toast({ title: 'Failed to update role', description, variant: 'destructive' });
    } finally {
      setUpdatingRole(null);
    }
  };

  if (loading) {
    return <Card><CardContent className="p-6"><Skeleton className="h-64 w-full" /></CardContent></Card>;
  }

  const roleCounts = {
    all: users.length,
    admin: users.filter(u => u.user_role === 'admin').length,
    moderator: users.filter(u => u.user_role === 'moderator').length,
    user: users.filter(u => !u.user_role || u.user_role === 'user').length,
  };

  const activeUsers = users.filter(u => {
    if (!u.last_entry_date) return false;
    const diff = Date.now() - new Date(u.last_entry_date).getTime();
    return diff < 7 * 24 * 60 * 60 * 1000;
  }).length;

  const dormantUsers = users.filter(u => {
    if (!u.last_entry_date) return true;
    const diff = Date.now() - new Date(u.last_entry_date).getTime();
    return diff > 30 * 24 * 60 * 60 * 1000;
  }).length;

  return (
    <div className="space-y-4">
      {/* Quick stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold">{users.length}</p>
            <p className="text-xs text-muted-foreground">Total Users</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-green-500">{activeUsers}</p>
            <p className="text-xs text-muted-foreground">Active (7d)</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-amber-500">{dormantUsers}</p>
            <p className="text-xs text-muted-foreground">Dormant (30d+)</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold">{(users.reduce((a, u) => a + u.entry_count, 0) / Math.max(users.length, 1)).toFixed(1)}</p>
            <p className="text-xs text-muted-foreground">Avg Entries/User</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">User Management</CardTitle>
          <div className="flex flex-col sm:flex-row gap-2 mt-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-[150px]">
                <Filter className="w-3.5 h-3.5 mr-1.5" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All ({roleCounts.all})</SelectItem>
                <SelectItem value="admin">Admins ({roleCounts.admin})</SelectItem>
                <SelectItem value="moderator">Moderators ({roleCounts.moderator})</SelectItem>
                <SelectItem value="user">Users ({roleCounts.user})</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortField)}>
              <SelectTrigger className="w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="created_at">Sort: Newest</SelectItem>
                <SelectItem value="entry_count">Sort: Most Entries</SelectItem>
                <SelectItem value="last_entry_date">Sort: Recently Active</SelectItem>
              </SelectContent>
            </Select>
            <Select value={String(pageSize)} onValueChange={(value) => setPageSize(Number(value))}>
              <SelectTrigger className="w-[120px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10 / page</SelectItem>
                <SelectItem value="15">15 / page</SelectItem>
                <SelectItem value="25">25 / page</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex items-center gap-1 sm:ml-auto">
              <Button type="button" size="icon" variant={viewMode === 'table' ? 'secondary' : 'outline'} onClick={() => setViewMode('table')}>
                <Rows3 className="w-4 h-4" />
              </Button>
              <Button type="button" size="icon" variant={viewMode === 'cards' ? 'secondary' : 'outline'} onClick={() => setViewMode('cards')}>
                <LayoutGrid className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {viewMode === 'table' ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead className="text-right">Entries</TableHead>
                    <TableHead>Last Active</TableHead>
                    <TableHead>Joined</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagedUsers.map((user) => {
                    const currentRole = (user.user_role || 'user') as AppRole;
                    const roleConfig = ROLE_CONFIG[currentRole];
                    const RoleIcon = roleConfig.icon;

                    return (
                      <TableRow key={user.user_id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={user.avatar_url || undefined} />
                              <AvatarFallback className="text-xs">
                                {(user.display_name || user.email)?.[0]?.toUpperCase() || '?'}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-sm font-medium">{user.display_name || '—'}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{user.email}</TableCell>
                        <TableCell>
                          <Select
                            value={currentRole}
                            onValueChange={(val) => handleRoleChange(user.user_id, val as AppRole)}
                            disabled={updatingRole === user.user_id}
                          >
                            <SelectTrigger className="w-[140px] h-8 text-xs">
                              <SelectValue>
                                <div className="flex items-center gap-1.5">
                                  <RoleIcon className="w-3.5 h-3.5" />
                                  <span>{roleConfig.label}</span>
                                </div>
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              {(Object.entries(ROLE_CONFIG) as [AppRole, typeof ROLE_CONFIG[AppRole]][]).map(([role, config]) => {
                                const Icon = config.icon;
                                return (
                                  <SelectItem key={role} value={role}>
                                    <div className="flex items-center gap-2">
                                      <Icon className="w-3.5 h-3.5" />
                                      <span>{config.label}</span>
                                    </div>
                                  </SelectItem>
                                );
                              })}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell className="text-right font-medium">{user.entry_count}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {user.last_entry_date
                            ? formatDistanceToNow(new Date(user.last_entry_date), { addSuffix: true })
                            : <span className="text-muted-foreground/50">Never</span>}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {format(new Date(user.created_at), 'MMM d, yyyy')}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {filtered.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                        No users found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 p-3">
              {pagedUsers.map((user) => {
                const currentRole = (user.user_role || 'user') as AppRole;
                return (
                  <div key={user.user_id} className="border rounded-lg p-3 space-y-3 bg-muted/20">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        <AvatarImage src={user.avatar_url || undefined} />
                        <AvatarFallback className="text-xs">{(user.display_name || user.email)?.[0]?.toUpperCase() || '?'}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{user.display_name || '—'}</p>
                        <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div><p className="text-muted-foreground">Entries</p><p className="font-medium">{user.entry_count}</p></div>
                      <div><p className="text-muted-foreground">Joined</p><p className="font-medium">{format(new Date(user.created_at), 'MMM d, yyyy')}</p></div>
                    </div>
                    <Select value={currentRole} onValueChange={(val) => handleRoleChange(user.user_id, val as AppRole)} disabled={updatingRole === user.user_id}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="user">User</SelectItem>
                        <SelectItem value="moderator">Moderator</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                );
              })}
              {filtered.length === 0 && <p className="text-sm text-muted-foreground">No users found</p>}
            </div>
          )}

          <div className="p-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <span>Showing {pagedUsers.length} of {filtered.length} filtered users ({users.length} total)</span>
            <div className="flex items-center gap-1">
              <Button type="button" size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                <ChevronLeft className="w-4 h-4" /> Prev
              </Button>
              <span>Page {page}/{totalPages}</span>
              <Button type="button" size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                Next <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
