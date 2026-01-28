/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { DurationEstimate } from '@/components/ai/DurationEstimate';
import { ItemCard } from '@/components/barang/ItemCard';

import { useAuth } from '@/hooks/useAuth';

import { Search, Package, CalendarIcon, Loader2 } from 'lucide-react';
import { format, addDays } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { supabase } from '@/integration/supabase/client';
import { toast } from 'sonner';

type ItemCondition = 'baik' | 'cukup' | 'rusak';

interface Barang {
    id: string;
    nama_barang: string;
    kategori: string;
    stok: number;
    kondisi: ItemCondition;
    deskripsi: string | null;
    lokasi: string | null;
    foto_url: string | null;
    averageRating?: number;
}

export default function DaftarBarang() {
    const [barang, setBarang] = useState<Barang[]>([]);
    const [filteredBarang, setFilteredBarang] = useState<Barang[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [selectedBarang, setSelectedBarang] = useState<Barang | null>(null);
    const [tanggalKembali, setTanggalKembali] = useState<Date | undefined>();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [dialogOpen, setDialogOpen] = useState(false);
    const { user } = useAuth();


    useEffect(() => {
        fetchBarang();
    }, []);

    useEffect(() => {
        const filtered = barang.filter(item =>
            item.nama_barang.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.kategori.toLowerCase().includes(searchQuery.toLowerCase())
        );
        setFilteredBarang(filtered);
    }, [searchQuery, barang]);

    const fetchBarang = async () => {
        try {
            // Fetch items with their reviews
            const { data: items, error } = await supabase
                .from('barang')
                .select('*')
                .order('nama_barang');

            if (error) throw error;

            // Fetch reviews for items
            const { data: reviews } = await supabase
                .from('reviews')
                .select('reviewee_id, rating')
                .eq('review_type', 'borrower_to_item');

            // Calculate average ratings
            const itemsWithRatings = items?.map(item => {
                const itemReviews = reviews?.filter(r => r.reviewee_id === item.id) || [];
                const avgRating = itemReviews.length > 0
                    ? itemReviews.reduce((sum, r) => sum + r.rating, 0) / itemReviews.length
                    : 0;
                return { ...item, averageRating: avgRating };
            }) || [];

            setBarang(itemsWithRatings as Barang[]);
            setFilteredBarang(itemsWithRatings as Barang[]);
        } catch (error) {
            console.error('Error fetching barang:', error);
        } finally {
            setLoading(false);
        }
    };

    const handlePinjam = async () => {
        if (!selectedBarang || !user || !tanggalKembali) {
            toast.error('Error', {
                description: 'Pilih tanggal pengembalian',
            });
            return;
        }

        setIsSubmitting(true);

        try {
            const { error } = await supabase.from('peminjaman').insert({
                user_id: user.id,
                barang_id: selectedBarang.id,
                tanggal_kembali: format(tanggalKembali, 'yyyy-MM-dd'),
            });

            if (error) throw error;

            toast.success('Berhasil', {
                description: 'Permintaan peminjaman telah diajukan',
            });

            setDialogOpen(false);
            setSelectedBarang(null);
            setTanggalKembali(undefined);
        } catch (error: any) {
            toast.error('Gagal', {
                description: error.message || 'Terjadi kesalahan saat mengajukan peminjaman',
            });
        } finally {
            setIsSubmitting(false);
        }
    };


    const handleDurationSelect = (days: number) => {
        setTanggalKembali(addDays(new Date(), days));
    };

    return (
        <DashboardLayout>
            <div className="space-y-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold">Daftar Barang</h1>
                        <p className="text-muted-foreground">Lihat dan pinjam barang yang tersedia</p>
                    </div>
                    <div className="relative w-full sm:w-80">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Cari barang..."
                            className="pl-9"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                ) : filteredBarang.length === 0 ? (
                    <Card>
                        <CardContent className="flex flex-col items-center justify-center py-12">
                            <Package className="h-16 w-16 text-muted-foreground/50" />
                            <p className="mt-4 text-lg font-medium">Tidak ada barang ditemukan</p>
                            <p className="text-muted-foreground">Coba ubah kata kunci pencarian</p>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {filteredBarang.map((item) => (
                            <ItemCard
                                key={item.id}
                                id={item.id}
                                nama_barang={item.nama_barang}
                                kategori={item.kategori}
                                stok={item.stok}
                                kondisi={item.kondisi}
                                deskripsi={item.deskripsi}
                                lokasi={item.lokasi}
                                foto_url={item.foto_url}
                                averageRating={item.averageRating}
                                disabled={item.stok === 0 || item.kondisi === 'rusak'}
                                onPinjam={() => {
                                    setSelectedBarang(item);
                                    setDialogOpen(true);
                                }}
                            />
                        ))}
                    </div>
                )}

                {/* Borrow Dialog */}
                <Dialog open={dialogOpen} onOpenChange={(open) => {
                    setDialogOpen(open);
                    if (!open) {
                        setSelectedBarang(null);
                        setTanggalKembali(undefined);
                    }
                }}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>Pinjam {selectedBarang?.nama_barang}</DialogTitle>
                            <DialogDescription>
                                Pilih tanggal pengembalian untuk mengajukan peminjaman
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            {selectedBarang && (
                                <DurationEstimate
                                    barangId={selectedBarang.id}
                                    onSelect={handleDurationSelect}
                                />
                            )}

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
