/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AspectRatio } from '@/components/ui/aspect-ratio';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { StarRating } from '@/components/reviews/StarRating';
import { DurationEstimate } from '@/components/ai/DurationEstimate';

import { useAuth } from '@/hooks/useAuth';

import {
    ArrowLeft,
    Package,
    MapPin,
    CalendarIcon,
    Loader2,
    Clock,
    User,
    CheckCircle2,
    XCircle,
    AlertCircle
} from 'lucide-react';
import { format, addDays } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { supabase } from '@/integration/supabase/client';
import { toast } from 'sonner';

type ItemCondition = 'baik' | 'cukup' | 'rusak';
type LoanStatus = 'pending' | 'approved' | 'rejected' | 'returned';

interface Barang {
    id: string;
    nama_barang: string;
    kategori: string;
    stok: number;
    kondisi: ItemCondition;
    deskripsi: string | null;
    lokasi: string | null;
    foto_url: string | null;
    created_at: string;
}

interface PeminjamanHistory {
    id: string;
    tanggal_pinjam: string;
    tanggal_kembali: string | null;
    tanggal_dikembalikan: string | null;
    status: LoanStatus;
    user_name?: string;
}

interface Review {
    id: string;
    rating: number;
    comment: string | null;
    created_at: string;
    reviewer_name?: string;
}

const kondisiConfig: Record<ItemCondition, { label: string; className: string }> = {
    baik: { label: 'Baik', className: 'bg-success/10 text-success border-success/20' },
    cukup: { label: 'Cukup', className: 'bg-warning/10 text-warning border-warning/20' },
    rusak: { label: 'Rusak', className: 'bg-destructive/10 text-destructive border-destructive/20' },
};

const statusConfig: Record<LoanStatus, { label: string; icon: React.ElementType; className: string }> = {
    pending: { label: 'Menunggu', icon: Clock, className: 'text-warning' },
    approved: { label: 'Disetujui', icon: CheckCircle2, className: 'text-success' },
    rejected: { label: 'Ditolak', icon: XCircle, className: 'text-destructive' },
    returned: { label: 'Dikembalikan', icon: CheckCircle2, className: 'text-info' },
};

export default function DetailBarang() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();


    const [barang, setBarang] = useState<Barang | null>(null);
    const [history, setHistory] = useState<PeminjamanHistory[]>([]);
    const [reviews, setReviews] = useState<Review[]>([]);
    const [averageRating, setAverageRating] = useState<number>(0);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [tanggalKembali, setTanggalKembali] = useState<Date | undefined>();
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (id) {
            fetchBarangDetails();
        }
    }, [id]);

    const fetchBarangDetails = async () => {
        if (!id) return;

        try {
            // Fetch barang details
            const { data: barangData, error: barangError } = await supabase
                .from('barang')
                .select('*')
                .eq('id', id)
                .maybeSingle();

            if (barangError) throw barangError;
            if (!barangData) {
                toast.error('Error', {
                    description: 'Barang tidak ditemukan',
                });
                navigate('/barang');
                return;
            }

            setBarang(barangData as Barang);

            // Fetch peminjaman history
            const { data: historyData, error: historyError } = await supabase
                .from('peminjaman')
                .select('id, tanggal_pinjam, tanggal_kembali, tanggal_dikembalikan, status, user_id')
                .eq('barang_id', id)
                .order('created_at', { ascending: false })
                .limit(10);

            if (!historyError && historyData) {
                // Get user names for history
                const userIds = [...new Set(historyData.map(h => h.user_id))];
                const { data: profiles } = await supabase
                    .from('profiles')
                    .select('user_id, name')
                    .in('user_id', userIds);

                const profileMap = new Map(profiles?.map(p => [p.user_id, p.name]) || []);

                setHistory(historyData.map(h => ({
                    ...h,
                    user_name: profileMap.get(h.user_id) || 'Unknown'
                })) as PeminjamanHistory[]);
            }

            // Fetch reviews
            const { data: reviewsData, error: reviewsError } = await supabase
                .from('reviews')
                .select('id, rating, comment, created_at, reviewer_id')
                .eq('reviewee_id', id)
                .eq('review_type', 'borrower_to_item')
                .order('created_at', { ascending: false });

            if (!reviewsError && reviewsData) {
                // Get reviewer names
                const reviewerIds = [...new Set(reviewsData.map(r => r.reviewer_id))];
                const { data: reviewerProfiles } = await supabase
                    .from('profiles')
                    .select('user_id, name')
                    .in('user_id', reviewerIds);

                const reviewerMap = new Map(reviewerProfiles?.map(p => [p.user_id, p.name]) || []);

                const reviewsWithNames = reviewsData.map(r => ({
                    ...r,
                    reviewer_name: reviewerMap.get(r.reviewer_id) || 'Anonim'
                }));

                setReviews(reviewsWithNames as Review[]);

                // Calculate average rating
                if (reviewsData.length > 0) {
                    const avg = reviewsData.reduce((sum, r) => sum + r.rating, 0) / reviewsData.length;
                    setAverageRating(avg);
                }
            }
        } catch (error) {
            console.error('Error fetching barang details:', error);
            toast.error('Error', {
                description: 'Gagal memuat data barang',
            });
        } finally {
            setLoading(false);
        }
    };

    const handleDurationSelect = (days: number) => {
        setTanggalKembali(addDays(new Date(), days));
    };

    const handlePinjam = async () => {
        if (!barang || !user || !tanggalKembali) {
            toast.error('Error', {
                description: 'Pilih tanggal pengembalian',
            })
            return;
        }

        setIsSubmitting(true);

        try {
            const { error } = await supabase.from('peminjaman').insert({
                user_id: user.id,
                barang_id: barang.id,
                tanggal_kembali: format(tanggalKembali, 'yyyy-MM-dd'),
            });

            if (error) throw error;

            toast.success('Berhasil', {
                description: 'Permintaan peminjaman telah diajukan',
            });

            setDialogOpen(false);
            setTanggalKembali(undefined);
            fetchBarangDetails(); // Refresh data
        } catch (error: any) {
            toast.error('Error', {
                description: error.message || 'Terjadi kesalahan saat mengajukan peminjaman',
            })
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) {
        return (
            <DashboardLayout>
                <div className="space-y-6">
                    <Skeleton className="h-8 w-32" />
                    <div className="grid gap-6 lg:grid-cols-3">
                        <div className="lg:col-span-2 space-y-6">
                            <Skeleton className="h-80 w-full rounded-xl" />
                            <Skeleton className="h-48 w-full rounded-xl" />
                        </div>
                        <Skeleton className="h-96 w-full rounded-xl" />
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    if (!barang) {
        return (
            <DashboardLayout>
                <div className="flex flex-col items-center justify-center py-12">
                    <Package className="h-16 w-16 text-muted-foreground/50" />
                    <p className="mt-4 text-lg font-medium">Barang tidak ditemukan</p>
                    <Button className="mt-4" onClick={() => navigate('/barang')}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Kembali ke Daftar Barang
                    </Button>
                </div>
            </DashboardLayout>
        );
    }

    const isAvailable = barang.stok > 0 && barang.kondisi !== 'rusak';
    const kondisiInfo = kondisiConfig[barang.kondisi];

    return (
        <DashboardLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => navigate('/barang')}>
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold">{barang.nama_barang}</h1>
                        <p className="text-muted-foreground">{barang.kategori}</p>
                    </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    {/* Main Content */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Photo & Details Card */}
                        <Card>
                            <CardContent className="p-0">
                                <div className="grid md:grid-cols-2">
                                    {/* Photo */}
                                    <div className="relative overflow-hidden bg-muted rounded-t-lg md:rounded-l-lg md:rounded-tr-none">
                                        <AspectRatio ratio={1}>
                                            {barang.foto_url ? (
                                                <img
                                                    src={barang.foto_url}
                                                    alt={barang.nama_barang}
                                                    className="object-cover w-full h-full"
                                                />
                                            ) : (
                                                <div className="flex items-center justify-center w-full h-full bg-gradient-to-br from-muted to-muted/50">
                                                    <Package className="h-24 w-24 text-muted-foreground/30" />
                                                </div>
                                            )}
                                        </AspectRatio>
                                    </div>

                                    {/* Details */}
                                    <div className="p-6 space-y-4">
                                        <div className="flex flex-wrap gap-2">
                                            <Badge
                                                variant={isAvailable ? "default" : "secondary"}
                                                className={cn(
                                                    isAvailable
                                                        ? "bg-success text-success-foreground"
                                                        : "bg-muted text-muted-foreground"
                                                )}
                                            >
                                                {isAvailable ? 'Tersedia' : 'Tidak Tersedia'}
                                            </Badge>
                                            <Badge variant="outline" className={cn('border', kondisiInfo.className)}>
                                                Kondisi: {kondisiInfo.label}
                                            </Badge>
                                        </div>

                                        {averageRating > 0 && (
                                            <div className="flex items-center gap-2">
                                                <StarRating rating={averageRating} size="md" />
                                                <span className="text-sm text-muted-foreground">
                                                    ({reviews.length} ulasan)
                                                </span>
                                            </div>
                                        )}

                                        <Separator />

                                        <div className="space-y-3">
                                            <div className="flex items-center gap-2 text-sm">
                                                <MapPin className="h-4 w-4 text-muted-foreground" />
                                                <span className="text-muted-foreground">Lokasi:</span>
                                                <span className="font-medium">{barang.lokasi || 'Gudang'}</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-sm">
                                                <Package className="h-4 w-4 text-muted-foreground" />
                                                <span className="text-muted-foreground">Stok:</span>
                                                <span className="font-medium">{barang.stok} unit</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-sm">
                                                <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                                                <span className="text-muted-foreground">Ditambahkan:</span>
                                                <span className="font-medium">
                                                    {format(new Date(barang.created_at), 'd MMMM yyyy', { locale: idLocale })}
                                                </span>
                                            </div>
                                        </div>

                                        {barang.deskripsi && (
                                            <>
                                                <Separator />
                                                <div>
                                                    <p className="text-sm font-medium mb-1">Deskripsi</p>
                                                    <p className="text-sm text-muted-foreground">{barang.deskripsi}</p>
                                                </div>
                                            </>
                                        )}

                                        <Separator />

                                        <Button
                                            className="w-full"
                                            disabled={!isAvailable}
                                            onClick={() => setDialogOpen(true)}
                                        >
                                            {isAvailable ? 'Pinjam Sekarang' : 'Tidak Tersedia'}
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Reviews Card */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Ulasan & Rating</CardTitle>
                                <CardDescription>
                                    {reviews.length > 0
                                        ? `${reviews.length} ulasan dari peminjam sebelumnya`
                                        : 'Belum ada ulasan untuk barang ini'
                                    }
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {reviews.length === 0 ? (
                                    <div className="text-center py-8 text-muted-foreground">
                                        <AlertCircle className="h-12 w-12 mx-auto mb-2 opacity-50" />
                                        <p>Belum ada ulasan</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {reviews.map((review) => (
                                            <div key={review.id} className="border-b last:border-0 pb-4 last:pb-0">
                                                <div className="flex items-center justify-between mb-2">
                                                    <div className="flex items-center gap-2">
                                                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                                                            <User className="h-4 w-4 text-primary" />
                                                        </div>
                                                        <span className="font-medium text-sm">{review.reviewer_name}</span>
                                                    </div>
                                                    <span className="text-xs text-muted-foreground">
                                                        {format(new Date(review.created_at), 'd MMM yyyy', { locale: idLocale })}
                                                    </span>
                                                </div>
                                                <StarRating rating={review.rating} size="sm" />
                                                {review.comment && (
                                                    <p className="text-sm text-muted-foreground mt-2">{review.comment}</p>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {/* Sidebar - Borrowing History */}
                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Riwayat Peminjaman</CardTitle>
                                <CardDescription>10 peminjaman terakhir</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {history.length === 0 ? (
                                    <div className="text-center py-8 text-muted-foreground">
                                        <Clock className="h-12 w-12 mx-auto mb-2 opacity-50" />
                                        <p>Belum ada riwayat peminjaman</p>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {history.map((item) => {
                                            const StatusIcon = statusConfig[item.status].icon;
                                            return (
                                                <div
                                                    key={item.id}
                                                    className="flex items-start gap-3 p-3 rounded-lg bg-muted/50"
                                                >
                                                    <StatusIcon className={cn('h-5 w-5 mt-0.5', statusConfig[item.status].className)} />
                                                    <div className="flex-1 min-w-0">
                                                        <p className="font-medium text-sm truncate">{item.user_name}</p>
                                                        <p className="text-xs text-muted-foreground">
                                                            {format(new Date(item.tanggal_pinjam), 'd MMM yyyy', { locale: idLocale })}
                                                            {item.tanggal_kembali && (
                                                                <> - {format(new Date(item.tanggal_kembali), 'd MMM yyyy', { locale: idLocale })}</>
                                                            )}
                                                        </p>
                                                        <Badge
                                                            variant="outline"
                                                            className={cn('mt-1 text-xs', statusConfig[item.status].className)}
                                                        >
                                                            {statusConfig[item.status].label}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>

                {/* Borrow Dialog */}
                <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>Pinjam {barang.nama_barang}</DialogTitle>
                            <DialogDescription>
                                Pilih tanggal pengembalian untuk mengajukan peminjaman
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <DurationEstimate
                                barangId={barang.id}
                                onSelect={handleDurationSelect}
                            />

                            <div className="space-y-2">
                                <Label>Tanggal Pengembalian</Label>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            className={cn(
                                                'w-full justify-start text-left font-normal',
                                                !tanggalKembali && 'text-muted-foreground'
                                            )}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {tanggalKembali ? format(tanggalKembali, 'd MMMM yyyy', { locale: idLocale }) : 'Pilih tanggal'}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" align="start">
                                        <Calendar
                                            mode="single"
                                            selected={tanggalKembali}
                                            onSelect={setTanggalKembali}
                                            disabled={(date) => date < new Date()}
                                            initialFocus
                                            className="pointer-events-auto"
                                        />
                                    </PopoverContent>
                                </Popover>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setDialogOpen(false)}>
                                Batal
                            </Button>
                            <Button onClick={handlePinjam} disabled={isSubmitting || !tanggalKembali}>
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Memproses...
                                    </>
                                ) : (
                                    'Ajukan Peminjaman'
                                )}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </DashboardLayout>
    );
}
