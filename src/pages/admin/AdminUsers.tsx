import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

import { Loader2, Users } from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { supabase } from '@/integration/supabase/client';

type AppRole = 'admin' | 'user';

interface UserData {
    id: string;
    name: string;
    email: string;
    created_at: string;
    role: AppRole;
}

const roleStyles: Record<AppRole, string> = {
    admin: 'bg-primary/10 text-primary border-primary/20',
    user: 'bg-secondary text-secondary-foreground border-border',
};

export default function AdminUsers() {
    const [users, setUsers] = useState<UserData[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            // First get all profiles
            const { data: profiles, error: profilesError } = await supabase
                .from('profiles')
                .select('user_id, name, email, created_at')
                .order('created_at', { ascending: false });

            if (profilesError) throw profilesError;

            // Then get all user roles
            const { data: roles, error: rolesError } = await supabase
                .from('user_roles')
                .select('user_id, role');

            if (rolesError) throw rolesError;

            // Combine the data
            const usersData = profiles?.map(profile => {
                const userRole = roles?.find(r => r.user_id === profile.user_id);
                return {
                    id: profile.user_id,
                    name: profile.name,
                    email: profile.email,
                    created_at: profile.created_at,
                    role: (userRole?.role as AppRole) || 'user',
                };
            }) || [];

            setUsers(usersData);
        } catch (error) {
            console.error('Error fetching users:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <DashboardLayout>
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-bold">Kelola User</h1>
                    <p className="text-muted-foreground">Lihat daftar user yang terdaftar</p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Daftar User</CardTitle>
                        <CardDescription>Semua user yang terdaftar di sistem</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {loading ? (
                            <div className="flex items-center justify-center py-12">
                                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                            </div>
                        ) : users.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-12">
                                <Users className="h-16 w-16 text-muted-foreground/50" />
                                <p className="mt-4 text-lg font-medium">Belum ada user</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Nama</TableHead>
                                            <TableHead>Email</TableHead>
                                            <TableHead>Role</TableHead>
                                            <TableHead>Terdaftar</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {users.map((user) => (
                                            <TableRow key={user.id} className="animate-fade-in">
                                                <TableCell className="font-medium">{user.name}</TableCell>
                                                <TableCell>{user.email}</TableCell>
                                                <TableCell>
                                                    <Badge variant="outline" className={cn('border capitalize', roleStyles[user.role])}>
                                                        {user.role}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>
                                                    {format(new Date(user.created_at), 'd MMM yyyy', { locale: id })}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </DashboardLayout>
    );
}
