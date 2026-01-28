/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integration/supabase/client';
import { toast } from 'sonner';
import {
    Sparkles,
    FileText,
    Loader2,
    Copy,
    Check,
} from 'lucide-react';

export default function AdminLaporan() {
    const [report, setReport] = useState('');
    const [loading, setLoading] = useState(false);
    const [copied, setCopied] = useState(false);

    const generateReport = async () => {
        setLoading(true);
        setReport('');

        try {
            const { data: peminjaman, error } = await supabase
                .from('peminjaman')
                .select(`
          *,
          barang(nama_barang, kategori),
          profiles!peminjaman_user_id_fkey(name)
        `)
                .order('created_at', { ascending: false });

            if (error) throw error;

            if (!peminjaman || peminjaman.length === 0) {
                toast.info('Tidak ada data peminjaman');
                return;
            }

            const { data, error: aiError } =
                await supabase.functions.invoke('ai-laporan', {
                    body: { peminjaman },
                });

            if (aiError) throw aiError;

            if (!data?.report) {
                toast.error('AI tidak menghasilkan laporan');
                return;
            }

            setReport(data.report);
            toast.success('Laporan berhasil dibuat');
        } catch (err: any) {
            console.error(err);
            toast.error('Gagal membuat laporan', {
                description: err.message,
            });
        } finally {
            setLoading(false);
        }
    };

    const copyToClipboard = async () => {
        try {
            await navigator.clipboard.writeText(report);
            setCopied(true);
            toast.success('Laporan disalin ke clipboard');

            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Gagal menyalin laporan');
        }
    };

    return (
        <DashboardLayout>
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-bold flex items-center gap-2">
                        <Sparkles className="h-6 w-6 text-primary" />
                        Laporan AI
                    </h1>
                    <p className="text-muted-foreground">
                        Generate laporan peminjaman bulanan secara otomatis dengan AI
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <FileText className="h-5 w-5" />
                            Generate Laporan Otomatis
                        </CardTitle>
                        <CardDescription>
                            AI akan menganalisis data peminjaman dan membuat ringkasan formal
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button
                            onClick={generateReport}
                            disabled={loading}
                            className="w-full sm:w-auto"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Membuat laporan...
                                </>
                            ) : (
                                <>
                                    <Sparkles className="mr-2 h-4 w-4" />
                                    Generate Laporan AI
                                </>
                            )}
                        </Button>
                    </CardContent>
                </Card>

                {report && (
                    <Card className="animate-slide-up">
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <CardTitle>Hasil Laporan</CardTitle>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={copyToClipboard}
                                >
                                    {copied ? (
                                        <>
                                            <Check className="mr-2 h-4 w-4" />
                                            Disalin
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="mr-2 h-4 w-4" />
                                            Salin
                                        </>
                                    )}
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="rounded-lg bg-muted/50 p-4">
                                <pre className="whitespace-pre-wrap text-sm leading-relaxed">
                                    {report}
                                </pre>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </DashboardLayout>
    );
}
