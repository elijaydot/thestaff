import { useAdminData } from '@/hooks/useAdminData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import { Search, Shield, ShieldCheck, User } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';

const ROLE_CONFIG = {
  admin: { label: 'Admin', icon: ShieldCheck, className: 'bg-destructive/10 text-destructive border-destructive/20' },
  moderator: { label: 'Moderator', icon: Shield, className: 'bg-accent/10 text-accent border-accent/20' },
  user: { label: 'User', icon: User, className: 'bg-muted text-muted-foreground border-border' },
} as const;

type AppRole = 'admin' | 'moderator' | 'user';

export function AdminUsers() {
  const { users, loading, refetch } = useAdminData();
  const [search, setSearch] = useState('');
  const [updatingRole, setUpdatingRole] = useState<string | null>(null);
  const { toast } = useToast();

  const filtered = users.filter(u =>
    (u.display_name || '').toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleRoleChange = async (userId: string, newRole: AppRole) => {
    setUpdatingRole(userId);
    try {
      // Remove existing role
      await supabase.from('user_roles').delete().eq('user_id', userId);

      // If not 'user' (default), insert the new role
      if (newRole !== 'user') {
        const { error } = await supabase.from('user_roles').insert({
          user_id: userId,
          role: newRole,
        });
        if (error) throw error;
      }

      toast({ title: `Role updated to ${newRole}` });
      refetch();
    } catch (err: any) {
      toast({ title: 'Failed to update role', description: err.message, variant: 'destructive' });
    } finally {
      setUpdatingRole(null);
    }
  };

  if (loading) {
    return <Card><CardContent className="p-6"><Skeleton className="h-64 w-full" /></CardContent></Card>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">User Management</CardTitle>
        <div className="relative mt-2">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="text-right">Entries</TableHead>
                <TableHead>Last Entry</TableHead>
                <TableHead>Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((user) => {
                const currentRole = (user as any).user_role as AppRole || 'user';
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
                      {user.last_entry_date ? format(new Date(user.last_entry_date), 'MMM d, yyyy') : '—'}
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
      </CardContent>
    </Card>
  );
}
