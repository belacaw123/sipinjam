import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/ui/status-badge';

import { useAuth } from '@/hooks/useAuth';
import { ClipboardList, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { supabase } from '@/integration/supabase/client';

type LoanStatus = 'pending' | 'approved' | 'rejected' | 'returned';

interface Peminjaman {
    id: string;
    tanggal_pinjam: string;
    tanggal_kembali: string | null;
    tanggal_dikembalikan: string | null;
    status: LoanStatus;
    catatan: string | null;
    barang: { nama_barang: string; kategori: string } | null;
}

export default function Peminjaman() {
    const [peminjaman, setPeminjaman] = useState<Peminjaman[]>([]);
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();

    useEffect(() => {
        if (user) {
            fetchPeminjaman();
        }
    }, [user]);

    const fetchPeminjaman = async () => {
        if (!user) return;

        try {
            const { data, error } = await supabase
                .from('peminjaman')
                .select('*, barang(nama_barang, kategori)')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setPeminjaman(data as unknown as Peminjaman[]);
        } catch (error) {
            console.error('Error fetching peminjaman:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <DashboardLayout>
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-bold">Riwayat Peminjaman</h1>
                    <p className="text-muted-foreground">Lihat status dan riwayat peminjaman Anda</p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Daftar Peminjaman</CardTitle>
                        <CardDescription>Semua permintaan peminjaman Anda</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {loading ? (
                            <div className="flex items-center justify-center py-12">
                                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                            </div>
                        ) : peminjaman.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-12">
                                <ClipboardList className="h-16 w-16 text-muted-foreground/50" />
                                <p className="mt-4 text-lg font-medium">Belum ada peminjaman</p>
                                <p className="text-muted-foreground">Mulai pinjam barang dari menu Daftar Barang</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Barang</TableHead>
                                            <TableHead>Kategori</TableHead>
                                            <TableHead>Tanggal Pinjam</TableHead>
                                            <TableHead>Tanggal Kembali</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Catatan</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {peminjaman.map((item) => (
                                            <TableRow key={item.id} className="animate-fade-in">
                                                <TableCell className="font-medium">
                                                    {item.barang?.nama_barang || 'N/A'}
                                                </TableCell>
                                                <TableCell>{item.barang?.kategori || 'N/A'}</TableCell>
                                                <TableCell>
                                                    {format(new Date(item.tanggal_pinjam), 'd MMM yyyy', { locale: id })}
                                                </TableCell>
                                                <TableCell>
                                                    {item.tanggal_kembali
                                                        ? format(new Date(item.tanggal_kembali), 'd MMM yyyy', { locale: id })
                                                        : '-'}
                                                </TableCell>
                                                <TableCell>
                                                    <StatusBadge status={item.status} />
                                                </TableCell>
                                                <TableCell className="max-w-[200px] truncate">
                                                    {item.catatan || '-'}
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
