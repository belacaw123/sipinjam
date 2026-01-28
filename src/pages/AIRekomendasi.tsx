/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';

import { Sparkles, Send, Loader2, Package, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integration/supabase/client';
import { toast } from 'sonner';

interface Recommendation {
    nama_barang: string;
    kategori: string;
    alasan: string;
    stok: number;
}

export default function AIRekomendasi() {
    const [query, setQuery] = useState('');
    const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim()) return;

        setLoading(true);
        setRecommendations([]);

        try {
            // Fetch available items first
            const { data: items, error } = await supabase
                .from('barang')
                .select('nama_barang, kategori, stok, deskripsi, kondisi')
                .gt('stok', 0)
                .neq('kondisi', 'rusak');

            if (error) throw error;

            // Call AI edge function for recommendations
            const { data, error: aiError } = await supabase.functions.invoke(
                'ai-rekomendasi',
                {
                    body: { query, items },
                }
            );

            if (aiError) throw aiError;

            if (data?.recommendations?.length > 0) {
                setRecommendations(data.recommendations);
            } else {
                toast.info('Tidak ada rekomendasi', {
                    description: 'Coba deskripsikan kebutuhan Anda dengan lebih detail',
                });
            }
        } catch (error: any) {
            console.error('Error getting recommendations:', error);

            toast.error('Terjadi Kesalahan', {
                description: error.message || 'Gagal mendapatkan rekomendasi',
            });
        } finally {
            setLoading(false);
        }
    };

    const exampleQueries = [
        'Saya ingin meminjam alat untuk presentasi',
        'Butuh peralatan untuk dokumentasi kegiatan',
        'Alat praktikum untuk pelajaran sains',
        'Peralatan untuk rapat guru',
    ];

    return (
        <DashboardLayout>
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-bold flex items-center gap-2">
                        <Sparkles className="h-6 w-6 text-primary" />
                        AI Rekomendasi Barang
                    </h1>
                    <p className="text-muted-foreground">
                        Deskripsikan kebutuhan Anda dan AI akan merekomendasikan barang yang sesuai
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Apa yang Anda butuhkan?</CardTitle>
                        <CardDescription>
                            Jelaskan kebutuhan Anda dalam bahasa sehari-hari
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <Textarea
                                placeholder="Contoh: Saya ingin meminjam alat untuk presentasi di kelas..."
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                rows={3}
                                disabled={loading}
                            />
                            <div className="flex flex-wrap gap-2">
                                {exampleQueries.map((example, index) => (
                                    <Badge
                                        key={index}
                                        variant="outline"
                                        className="cursor-pointer hover:bg-accent transition-colors"
                                        onClick={() => setQuery(example)}
                                    >
                                        {example}
                                    </Badge>
                                ))}
                            </div>
                            <Button type="submit" disabled={loading || !query.trim()}>
                                {loading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Mencari rekomendasi...
                                    </>
                                ) : (
                                    <>
                                        <Send className="mr-2 h-4 w-4" />
                                        Dapatkan Rekomendasi
                                    </>
                                )}
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {recommendations.length > 0 && (
                    <div className="space-y-4">
                        <h2 className="text-lg font-semibold">Rekomendasi untuk Anda</h2>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {recommendations.map((rec, index) => (
                                <Card key={index} className="animate-slide-up" style={{ animationDelay: `${index * 100}ms` }}>
                                    <CardHeader className="pb-3">
                                        <div className="flex items-start justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                                                    <Package className="h-5 w-5 text-primary" />
                                                </div>
                                                <div>
                                                    <CardTitle className="text-base">{rec.nama_barang}</CardTitle>
                                                    <CardDescription>{rec.kategori}</CardDescription>
                                                </div>
                                            </div>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                        <p className="text-sm text-muted-foreground">{rec.alasan}</p>
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm">Stok: <span className="font-semibold">{rec.stok}</span></span>
                                            <Button size="sm" variant="outline" onClick={() => navigate('/barang')}>
                                                Pinjam
                                                <ArrowRight className="ml-2 h-4 w-4" />
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}
