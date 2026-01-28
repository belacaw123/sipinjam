import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { StarRating } from '@/components/reviews/StarRating';
import { ReviewForm } from '@/components/reviews/ReviewForm';

import { useAuth } from '@/hooks/useAuth';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { History, Loader2, Star } from 'lucide-react';
import { supabase } from '@/integration/supabase/client';

type LoanStatus = 'pending' | 'approved' | 'rejected' | 'returned';

interface Review {
    id: string;
    rating: number;
    comment: string | null;
    review_type: string;
}

interface Peminjaman {
    id: string;
    tanggal_pinjam: string;
    tanggal_kembali: string | null;
    tanggal_dikembalikan: string | null;
    status: LoanStatus;
    catatan: string | null;
    barang: { id: string; nama_barang: string; kategori: string } | null;
    reviews: Review[];
}

export default function RiwayatPeminjaman() {
    const { user } = useAuth();
    const [loans, setLoans] = useState<Peminjaman[]>([]);
    const [loading, setLoading] = useState(true);
    const [reviewModal, setReviewModal] = useState<{
        open: boolean;
        peminjamanId: string;
        itemName: string;
        barangId: string;
    }>({ open: false, peminjamanId: '', itemName: '', barangId: '' });

    useEffect(() => {
        if (user) {
            fetchHistory();
        }
    }, [user]);

    const fetchHistory = async () => {
        try {
            const { data, error } = await supabase
                .from('peminjaman')
                .select(`
          id, tanggal_pinjam, tanggal_kembali, tanggal_dikembalikan, status, catatan,
          barang:barang_id(id, nama_barang, kategori),
          reviews(id, rating, comment, review_type)
        `)
                .eq('user_id', user!.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setLoans(data as unknown as Peminjaman[]);
        } catch (error) {
            console.error('Error fetching history:', error);
        } finally {
            setLoading(false);
        }
    };

    const hasReviewed = (loan: Peminjaman) => {
        return loan.reviews?.some(r => r.review_type === 'borrower_to_item');
    };

    const getItemReview = (loan: Peminjaman) => {
        return loan.reviews?.find(r => r.review_type === 'borrower_to_item');
    };

    return (
        <DashboardLayout>
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-bold">Riwayat Peminjaman</h1>
                    <p className="text-muted-foreground">Lihat semua riwayat peminjaman Anda</p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Daftar Riwayat</CardTitle>
                        <CardDescription>Semua peminjaman yang pernah Anda lakukan</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {loading ? (
                            <div className="flex items-center justify-center py-12">
                                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                            </div>
                        ) : loans.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-12">
                                <History className="h-16 w-16 text-muted-foreground/50" />
                                <p className="mt-4 text-lg font-medium">Belum ada riwayat</p>
                                <p className="text-sm text-muted-foreground">Anda belum pernah meminjam barang</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Barang</TableHead>
                                            <TableHead>Tanggal Pinjam</TableHead>
                                            <TableHead>Tanggal Kembali</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Rating</TableHead>
                                            <TableHead>Aksi</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {loans.map((loan) => {
                                            const review = getItemReview(loan);
                                            return (
                                                <TableRow key={loan.id} className="animate-fade-in">
                                                    <TableCell>
                                                        <div>
                                                            <p className="font-medium">{loan.barang?.nama_barang || 'N/A'}</p>
                                                            <p className="text-xs text-muted-foreground">{loan.barang?.kategori}</p>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>
                                                        {format(new Date(loan.tanggal_pinjam), 'd MMM yyyy', { locale: id })}
                                                    </TableCell>
                                                    <TableCell>
                                                        {loan.tanggal_dikembalikan
                                                            ? format(new Date(loan.tanggal_dikembalikan), 'd MMM yyyy', { locale: id })
                                                            : loan.tanggal_kembali
                                                                ? format(new Date(loan.tanggal_kembali), 'd MMM yyyy', { locale: id })
                                                                : '-'}
                                                    </TableCell>
                                                    <TableCell>
                                                        <StatusBadge status={loan.status} />
                                                    </TableCell>
                                                    <TableCell>
                                                        {review ? (
                                                            <StarRating rating={review.rating} size="sm" showValue={false} />
                                                        ) : (
                                                            <span className="text-xs text-muted-foreground">-</span>
                                                        )}
                                                    </TableCell>
                                                    <TableCell>
                                                        {loan.status === 'returned' && !hasReviewed(loan) && (
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => setReviewModal({
                                                                    open: true,
                                                                    peminjamanId: loan.id,
                                                                    itemName: loan.barang?.nama_barang || '',
                                                                    barangId: loan.barang?.id || '',
                                                                })}
                                                            >
                                                                <Star className="h-4 w-4 mr-1" />
                                                                Beri Rating
                                                            </Button>
                                                        )}
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            <ReviewForm
                open={reviewModal.open}
                onOpenChange={(open) => setReviewModal(prev => ({ ...prev, open }))}
                peminjamanId={reviewModal.peminjamanId}
                revieweeId={reviewModal.barangId}
                reviewType="borrower_to_item"
                itemName={reviewModal.itemName}
                onSuccess={fetchHistory}
            />
        </DashboardLayout>
    );
}
