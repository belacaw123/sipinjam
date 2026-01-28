/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { BorrowerRiskBadge } from '@/components/ai/BorrowerRiskBadge';
import { ReviewForm } from '@/components/reviews/ReviewForm';

import { Check, X, RotateCcw, Loader2, ClipboardList } from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { supabase } from '@/integration/supabase/client';
import { toast } from 'sonner';

type LoanStatus = 'pending' | 'approved' | 'rejected' | 'returned';

interface Peminjaman {
    id: string;
    user_id: string;
    tanggal_pinjam: string;
    tanggal_kembali: string | null;
    status: LoanStatus;
    catatan: string | null;
    barang: { nama_barang: string; kategori: string } | null;
    profiles: { name: string; email: string } | null;
}

export default function AdminPersetujuan() {
    const [peminjaman, setPeminjaman] = useState<Peminjaman[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [action, setAction] = useState<'approve' | 'reject' | 'return' | null>(null);
    const [catatan, setCatatan] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [reviewModal, setReviewModal] = useState<{
        open: boolean;
        peminjamanId: string;
        userId: string;
    }>({ open: false, peminjamanId: '', userId: '' });


    useEffect(() => {
        fetchPeminjaman();
    }, []);

    const fetchPeminjaman = async () => {
        try {
            const { data, error } = await supabase
                .from('peminjaman')
                .select(`
          *,
          barang(nama_barang, kategori),
          profiles!peminjaman_user_id_fkey(name, email)
        `)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setPeminjaman(data as unknown as Peminjaman[]);
        } catch (error) {
            console.error('Error fetching peminjaman:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleAction = async () => {
        if (!selectedId || !action) return;

        setIsSubmitting(true);

        try {
            const updateData: { status: LoanStatus; catatan?: string; tanggal_dikembalikan?: string } = {
                status: action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'returned',
            };

            if (catatan) {
                updateData.catatan = catatan;
            }

            if (action === 'return') {
                updateData.tanggal_dikembalikan = format(new Date(), 'yyyy-MM-dd');
            }

            const { error } = await supabase
                .from('peminjaman')
                .update(updateData)
                .eq('id', selectedId);

            if (error) throw error;

            // Send notification
            const loan = peminjaman.find(p => p.id === selectedId);
            if (loan) {
                const notifType = action === 'approve' ? 'approval' : action === 'reject' ? 'rejection' : 'general';
                const title = action === 'approve'
                    ? 'Peminjaman Disetujui'
                    : action === 'reject'
                        ? 'Peminjaman Ditolak'
                        : 'Barang Dikembalikan';
                const message = action === 'approve'
                    ? `Peminjaman ${loan.barang?.nama_barang} telah disetujui`
                    : action === 'reject'
                        ? `Peminjaman ${loan.barang?.nama_barang} ditolak. ${catatan || ''}`
                        : `Barang ${loan.barang?.nama_barang} telah dikembalikan`;

                await supabase.functions.invoke('send-notification', {
                    body: {
                        user_id: loan.user_id,
                        title,
                        message,
                        type: notifType,
                        related_peminjaman_id: selectedId,
                        send_email: true,
                    },
                });
            }

            toast.success('Berhasil', {
                description:
                    action === 'approve'
                        ? 'Peminjaman disetujui'
                        : action === 'reject'
                            ? 'Peminjaman ditolak'
                            : 'Barang telah dikembalikan',
            });

            if (action === 'return' && loan) {
                setReviewModal({
                    open: true,
                    peminjamanId: selectedId,
                    userId: loan.user_id,
                });
            }

            setSelectedId(null);
            setAction(null);
            setCatatan('');
            fetchPeminjaman();
        } catch (error: any) {
            toast.error('Error', {
                description: error.message || 'Gagal memproses peminjaman',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const openDialog = (id: string, actionType: 'approve' | 'reject' | 'return') => {
        setSelectedId(id);
        setAction(actionType);
        setCatatan('');
    };

    return (
        <DashboardLayout>
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-bold">Persetujuan Peminjaman</h1>
                    <p className="text-muted-foreground">Kelola permintaan peminjaman dari user</p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Daftar Peminjaman</CardTitle>
                        <CardDescription>Semua permintaan peminjaman dengan prediksi risiko AI</CardDescription>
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
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Peminjam</TableHead>
                                            <TableHead>Risiko AI</TableHead>
                                            <TableHead>Barang</TableHead>
                                            <TableHead>Tgl Pinjam</TableHead>
                                            <TableHead>Tgl Kembali</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Aksi</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {peminjaman.map((item) => (
                                            <TableRow key={item.id} className="animate-fade-in">
                                                <TableCell>
                                                    <div>
                                                        <p className="font-medium">{item.profiles?.name || 'N/A'}</p>
                                                        <p className="text-xs text-muted-foreground">{item.profiles?.email}</p>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <BorrowerRiskBadge userId={item.user_id} />
                                                </TableCell>
                                                <TableCell>
                                                    <div>
                                                        <p className="font-medium">{item.barang?.nama_barang || 'N/A'}</p>
                                                        <p className="text-xs text-muted-foreground">{item.barang?.kategori}</p>
                                                    </div>
                                                </TableCell>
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
                                                <TableCell>
                                                    <div className="flex gap-2">
                                                        {item.status === 'pending' && (
                                                            <>
                                                                <Button size="sm" variant="outline" className="text-success hover:text-success" onClick={() => openDialog(item.id, 'approve')}>
                                                                    <Check className="h-4 w-4" />
                                                                </Button>
                                                                <Button size="sm" variant="outline" className="text-destructive hover:text-destructive" onClick={() => openDialog(item.id, 'reject')}>
                                                                    <X className="h-4 w-4" />
                                                                </Button>
                                                            </>
                                                        )}
                                                        {item.status === 'approved' && (
                                                            <Button size="sm" variant="outline" onClick={() => openDialog(item.id, 'return')}>
                                                                <RotateCcw className="mr-2 h-4 w-4" />
                                                                Kembalikan
                                                            </Button>
                                                        )}
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Dialog open={!!selectedId} onOpenChange={(open) => { if (!open) { setSelectedId(null); setAction(null); } }}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>
                                {action === 'approve' && 'Setujui Peminjaman'}
                                {action === 'reject' && 'Tolak Peminjaman'}
                                {action === 'return' && 'Konfirmasi Pengembalian'}
                            </DialogTitle>
                            <DialogDescription>
                                {action === 'approve' && 'Peminjaman akan disetujui dan user akan dapat mengambil barang.'}
                                {action === 'reject' && 'Peminjaman akan ditolak. Berikan alasan penolakan.'}
                                {action === 'return' && 'Barang akan ditandai sebagai dikembalikan. Anda dapat memberikan rating kepada peminjam.'}
                            </DialogDescription>
                        </DialogHeader>
                        <div className="py-4">
                            <Textarea
                                placeholder="Catatan (opsional)..."
                                value={catatan}
                                onChange={(e) => setCatatan(e.target.value)}
                                rows={3}
                            />
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setSelectedId(null)}>
                                Batal
                            </Button>
                            <Button
                                onClick={handleAction}
                                disabled={isSubmitting}
                                variant={action === 'reject' ? 'destructive' : 'default'}
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Memproses...
                                    </>
                                ) : (
                                    action === 'approve' ? 'Setujui' : action === 'reject' ? 'Tolak' : 'Konfirmasi'
                                )}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                <ReviewForm
                    open={reviewModal.open}
                    onOpenChange={(open) => setReviewModal(prev => ({ ...prev, open }))}
                    peminjamanId={reviewModal.peminjamanId}
                    revieweeId={reviewModal.userId}
                    reviewType="admin_to_borrower"
                    itemName="Peminjam"
                    onSuccess={() => { }}
                />
            </div>
        </DashboardLayout>
    );
}
