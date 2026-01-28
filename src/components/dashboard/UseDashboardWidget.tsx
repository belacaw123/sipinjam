import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Package, Clock, Sparkles, CheckCircle, AlertTriangle, XCircle, ArrowRight } from 'lucide-react';

import { useAuth } from '@/hooks/useAuth';
import { differenceInDays } from 'date-fns';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { supabase } from '@/integration/supabase/client';

interface BorrowedItem {
    id: string;
    barang: { nama_barang: string; kategori: string };
    tanggal_pinjam: string;
    tanggal_kembali: string | null;
    status: string;
}

interface AIRecommendation {
    nama_barang: string;
    kategori: string;
    alasan: string;
    stok: number;
}

export function CurrentlyBorrowedWidget() {
    const { user } = useAuth();
    const [items, setItems] = useState<BorrowedItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) return;

        const fetchBorrowed = async () => {
            const { data } = await supabase
                .from('peminjaman')
                .select('id, tanggal_pinjam, tanggal_kembali, status, barang:barang_id(nama_barang, kategori)')
                .eq('user_id', user.id)
                .in('status', ['approved', 'pending'])
                .order('tanggal_pinjam', { ascending: false })
                .limit(5);

            if (data) {
                setItems(data as unknown as BorrowedItem[]);
            }
            setLoading(false);
        };

        fetchBorrowed();
    }, [user]);

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'approved': return <CheckCircle className="h-4 w-4 text-green-500" />;
            case 'pending': return <Clock className="h-4 w-4 text-yellow-500" />;
            default: return null;
        }
    };

    const getDaysRemaining = (returnDate: string | null) => {
        if (!returnDate) return null;
        const days = differenceInDays(new Date(returnDate), new Date());
        if (days < 0) return { text: `Telat ${Math.abs(days)} hari`, isLate: true };
        if (days === 0) return { text: 'Hari ini', isLate: false };
        return { text: `${days} hari lagi`, isLate: false };
    };

    if (loading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Package className="h-5 w-5" />
                        Sedang Dipinjam
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    {[1, 2, 3].map((i) => (
                        <Skeleton key={i} className="h-16 w-full" />
                    ))}
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                    <Package className="h-5 w-5 text-primary" />
                    Sedang Dipinjam
                </CardTitle>
                <Link to="/peminjaman">
                    <Button variant="ghost" size="sm">
                        Lihat Semua <ArrowRight className="h-4 w-4 ml-1" />
                    </Button>
                </Link>
            </CardHeader>
            <CardContent>
                {items.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                        <Package className="h-12 w-12 mx-auto mb-2 opacity-50" />
                        <p>Tidak ada barang yang sedang dipinjam</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {items.map((item) => {
                            const remaining = getDaysRemaining(item.tanggal_kembali);
                            return (
                                <div
                                    key={item.id}
                                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                                >
                                    <div className="flex items-center gap-3">
                                        {getStatusIcon(item.status)}
                                        <div>
                                            <p className="font-medium">{item.barang.nama_barang}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {item.barang.kategori}
                                            </p>
                                        </div>
                                    </div>
                                    {remaining && (
                                        <Badge variant={remaining.isLate ? 'destructive' : 'secondary'}>
                                            {remaining.isLate && <AlertTriangle className="h-3 w-3 mr-1" />}
                                            {remaining.text}
                                        </Badge>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

export function TransactionStatusWidget() {
    const { user } = useAuth();
    const [stats, setStats] = useState({ pending: 0, approved: 0, rejected: 0, returned: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) return;

        const fetchStats = async () => {
            const { data } = await supabase
                .from('peminjaman')
                .select('status')
                .eq('user_id', user.id);

            if (data) {
                const counts = data.reduce((acc, item) => {
                    acc[item.status] = (acc[item.status] || 0) + 1;
                    return acc;
                }, {} as Record<string, number>);

                setStats({
                    pending: counts.pending || 0,
                    approved: counts.approved || 0,
                    rejected: counts.rejected || 0,
                    returned: counts.returned || 0,
                });
            }
            setLoading(false);
        };

        fetchStats();
    }, [user]);

    const statusItems = [
        { key: 'pending', label: 'Menunggu', icon: Clock, color: 'text-yellow-500 bg-yellow-500/10' },
        { key: 'approved', label: 'Disetujui', icon: CheckCircle, color: 'text-green-500 bg-green-500/10' },
        { key: 'rejected', label: 'Ditolak', icon: XCircle, color: 'text-red-500 bg-red-500/10' },
        { key: 'returned', label: 'Dikembalikan', icon: Package, color: 'text-blue-500 bg-blue-500/10' },
    ];

    if (loading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Status Transaksi</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 gap-3">
                        {[1, 2, 3, 4].map((i) => (
                            <Skeleton key={i} className="h-20 w-full" />
                        ))}
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Status Transaksi</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-2 gap-3">
                    {statusItems.map(({ key, label, icon: Icon, color }) => (
                        <div
                            key={key}
                            className={cn('p-4 rounded-lg text-center', color.split(' ')[1])}
                        >
                            <Icon className={cn('h-6 w-6 mx-auto mb-1', color.split(' ')[0])} />
                            <p className="text-2xl font-bold">{stats[key as keyof typeof stats]}</p>
                            <p className="text-xs text-muted-foreground">{label}</p>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}

export function AIRecommendationWidget() {
    const [recommendations, setRecommendations] = useState<AIRecommendation[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchRecommendations = async () => {
            try {
                // Get popular items based on borrowing frequency
                const { data: items } = await supabase
                    .from('barang')
                    .select('*')
                    .gt('stok', 0)
                    .limit(10);

                if (!items || items.length === 0) {
                    setLoading(false);
                    return;
                }

                const { data, error } = await supabase.functions.invoke('ai-rekomendasi', {
                    body: {
                        query: 'Rekomendasikan 3 barang populer untuk kegiatan sekolah hari ini',
                        items,
                    },
                });

                if (!error && data?.recommendations) {
                    setRecommendations(data.recommendations.slice(0, 3));
                }
            } catch (error) {
                console.error('Error fetching AI recommendations:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchRecommendations();
    }, []);

    if (loading) {
        return (
            <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Sparkles className="h-5 w-5 text-primary" />
                        Rekomendasi AI Hari Ini
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    {[1, 2, 3].map((i) => (
                        <Skeleton key={i} className="h-16 w-full" />
                    ))}
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" />
                    Rekomendasi AI Hari Ini
                </CardTitle>
                <Link to="/ai-rekomendasi">
                    <Button variant="ghost" size="sm">
                        Lihat Lebih <ArrowRight className="h-4 w-4 ml-1" />
                    </Button>
                </Link>
            </CardHeader>
            <CardContent>
                {recommendations.length === 0 ? (
                    <div className="text-center py-6 text-muted-foreground">
                        <Sparkles className="h-10 w-10 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">Belum ada rekomendasi tersedia</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {recommendations.map((rec, i) => (
                            <div
                                key={i}
                                className="p-3 rounded-lg bg-background border"
                            >
                                <div className="flex items-center justify-between mb-1">
                                    <p className="font-medium">{rec.nama_barang}</p>
                                    <Badge variant="outline">{rec.kategori}</Badge>
                                </div>
                                <p className="text-xs text-muted-foreground">{rec.alasan}</p>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
