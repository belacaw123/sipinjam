import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';


import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/hooks/useAuth';

import { Package, ClipboardList, CheckCircle2, Clock, Users } from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { supabase } from '@/integration/supabase/client';
import { StatusBadge } from '@/components/ui/status-badge';
import { AIRecommendationWidget, CurrentlyBorrowedWidget, TransactionStatusWidget } from '@/components/dashboard/UseDashboardWidget';
import { StatCard } from '@/components/ui/stat-card';


type LoanStatus = 'pending' | 'approved' | 'rejected' | 'returned';

interface Peminjaman {
    id: string;
    tanggal_pinjam: string;
    tanggal_kembali: string | null;
    status: LoanStatus;
    barang: { nama_barang: string; kategori: string } | null;
}

interface Stats {
    totalBarang: number;
    totalPeminjaman: number;
    sedangDipinjam: number;
    menungguPersetujuan: number;
    totalUsers?: number;
}

interface ChartData {
    name: string;
    peminjaman: number;
}

export default function Dashboard() {
    const { role, profile } = useAuth();
    const [stats, setStats] = useState<Stats>({ totalBarang: 0, totalPeminjaman: 0, sedangDipinjam: 0, menungguPersetujuan: 0, totalUsers: 0 });
    const [recentLoans, setRecentLoans] = useState<Peminjaman[]>([]);
    const [chartData, setChartData] = useState<ChartData[]>([]);
    const [, setLoading] = useState(true);

    useEffect(() => {
        fetchDashboardData();
    }, [role]);

    const fetchDashboardData = async () => {
        try {
            // Fetch stats
            const { count: totalBarang } = await supabase.from('barang').select('*', { count: 'exact', head: true });
            const { count: totalPeminjaman } = await supabase.from('peminjaman').select('*', { count: 'exact', head: true });
            const { count: sedangDipinjam } = await supabase.from('peminjaman').select('*', { count: 'exact', head: true }).eq('status', 'approved');
            const { count: menungguPersetujuan } = await supabase.from('peminjaman').select('*', { count: 'exact', head: true }).eq('status', 'pending');

            let totalUsers = 0;
            if (role === 'admin') {
                const { count } = await supabase.from('profiles').select('*', { count: 'exact', head: true });
                totalUsers = count || 0;
            }

            setStats({
                totalBarang: totalBarang || 0,
                totalPeminjaman: totalPeminjaman || 0,
                sedangDipinjam: sedangDipinjam || 0,
                menungguPersetujuan: menungguPersetujuan || 0,
                totalUsers,
            });

            // Fetch recent loans
            const { data: loans } = await supabase
                .from('peminjaman')
                .select('id, tanggal_pinjam, tanggal_kembali, status, barang(nama_barang, kategori)')
                .order('created_at', { ascending: false })
                .limit(5);

            if (loans) {
                setRecentLoans(loans as unknown as Peminjaman[]);
            }

            // Generate real chart data based on actual loans
            const sixMonthsAgo = new Date();
            sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);

            const { data: loansByMonth } = await supabase
                .from('peminjaman')
                .select('created_at')
                .gte('created_at', sixMonthsAgo.toISOString());

            const monthCounts: Record<string, number> = {};
            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

            // Initialize last 6 months
            for (let i = 5; i >= 0; i--) {
                const d = new Date();
                d.setMonth(d.getMonth() - i);
                const key = months[d.getMonth()];
                monthCounts[key] = 0;
            }

            loansByMonth?.forEach(loan => {
                const date = new Date(loan.created_at);
                const key = months[date.getMonth()];
                if (monthCounts[key] !== undefined) {
                    monthCounts[key]++;
                }
            });

            setChartData(Object.entries(monthCounts).map(([name, peminjaman]) => ({ name, peminjaman })));

        } catch (error) {
            console.error('Error fetching dashboard data:', error);
        } finally {
            setLoading(false);
        }
    };

    // User Dashboard
    if (role !== 'admin') {
        return (
            <DashboardLayout>
                <div className="space-y-6">
                    {/* Header */}
                    <div className="animate-fade-in">
                        <h1 className="text-2xl font-bold">
                            Selamat datang, {profile?.name || 'User'}! 👋
                        </h1>
                        <p className="mt-1 text-muted-foreground">
                            Lihat status peminjaman dan ajukan permintaan baru.
                        </p>
                    </div>

                    {/* User Dashboard Widgets */}
                    <div className="grid gap-6 md:grid-cols-2">
                        <CurrentlyBorrowedWidget />
                        <TransactionStatusWidget />
                    </div>

                    {/* AI Recommendations */}
                    <AIRecommendationWidget />

                    {/* Recent Loans */}
                    <Card className="animate-slide-up">
                        <CardHeader>
                            <CardTitle>Peminjaman Terbaru</CardTitle>
                            <CardDescription>Daftar peminjaman terakhir Anda</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {recentLoans.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-8 text-center">
                                    <ClipboardList className="h-12 w-12 text-muted-foreground/50" />
                                    <p className="mt-4 text-muted-foreground">Belum ada peminjaman</p>
                                </div>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Barang</TableHead>
                                            <TableHead>Tanggal Pinjam</TableHead>
                                            <TableHead>Status</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {recentLoans.map((loan) => (
                                            <TableRow key={loan.id}>
                                                <TableCell className="font-medium">
                                                    {loan.barang?.nama_barang || 'N/A'}
                                                </TableCell>
                                                <TableCell>
                                                    {format(new Date(loan.tanggal_pinjam), 'd MMM yyyy', { locale: id })}
                                                </TableCell>
                                                <TableCell>
                                                    <StatusBadge status={loan.status} />
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </DashboardLayout>
        );
    }

    // Admin Dashboard
    return (
        <DashboardLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="animate-fade-in">
                    <h1 className="text-2xl font-bold">
                        Selamat datang, {profile?.name || 'Admin'}! 👋
                    </h1>
                    <p className="mt-1 text-muted-foreground">
                        Kelola peminjaman barang sekolah dari dashboard ini.
                    </p>
                </div>

                {/* Stats Grid */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    <StatCard
                        title="Total Barang"
                        value={stats.totalBarang}
                        icon={<Package className="h-6 w-6" />}
                        variant="primary"
                    />
                    <StatCard
                        title="Total Peminjaman"
                        value={stats.totalPeminjaman}
                        icon={<ClipboardList className="h-6 w-6" />}
                        variant="success"
                    />
                    <StatCard
                        title="Sedang Dipinjam"
                        value={stats.sedangDipinjam}
                        icon={<CheckCircle2 className="h-6 w-6" />}
                        variant="warning"
                    />
                    <StatCard
                        title="Menunggu Persetujuan"
                        value={stats.menungguPersetujuan}
                        icon={<Clock className="h-6 w-6" />}
                        variant="purple"
                    />
                    <StatCard
                        title="Total User"
                        value={stats.totalUsers || 0}
                        icon={<Users className="h-6 w-6" />}
                        variant="primary"
                    />
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                    {/* Chart */}
                    <Card className="animate-slide-up">
                        <CardHeader>
                            <CardTitle>Grafik Peminjaman</CardTitle>
                            <CardDescription>Statistik peminjaman 6 bulan terakhir</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="h-[300px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={chartData}>
                                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                        <XAxis dataKey="name" className="text-xs" />
                                        <YAxis className="text-xs" />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: 'hsl(var(--card))',
                                                border: '1px solid hsl(var(--border))',
                                                borderRadius: '8px'
                                            }}
                                        />
                                        <Bar dataKey="peminjaman" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Recent Loans */}
                    <Card className="animate-slide-up">
                        <CardHeader>
                            <CardTitle>Peminjaman Terbaru</CardTitle>
                            <CardDescription>Daftar peminjaman terakhir</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {recentLoans.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-8 text-center">
                                    <ClipboardList className="h-12 w-12 text-muted-foreground/50" />
                                    <p className="mt-4 text-muted-foreground">Belum ada peminjaman</p>
                                </div>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Barang</TableHead>
                                            <TableHead>Tanggal Pinjam</TableHead>
                                            <TableHead>Status</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {recentLoans.map((loan) => (
                                            <TableRow key={loan.id}>
                                                <TableCell className="font-medium">
                                                    {loan.barang?.nama_barang || 'N/A'}
                                                </TableCell>
                                                <TableCell>
                                                    {format(new Date(loan.tanggal_pinjam), 'd MMM yyyy', { locale: id })}
                                                </TableCell>
                                                <TableCell>
                                                    <StatusBadge status={loan.status} />
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </DashboardLayout>
    );
}
