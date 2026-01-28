/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integration/supabase/client';
import { toast } from 'sonner';
import {
    Plus,
    Pencil,
    Trash2,
    Search,
    Loader2,
    Package,
    ImageIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { PhotoUpload } from '@/components/barang/PhotoUpload';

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
}

const kondisiStyles: Record<ItemCondition, string> = {
    baik: 'bg-success/10 text-success border-success/20',
    cukup: 'bg-warning/10 text-warning border-warning/20',
    rusak: 'bg-destructive/10 text-destructive border-destructive/20',
};

const emptyBarang = {
    nama_barang: '',
    kategori: '',
    stok: 1,
    kondisi: 'baik' as ItemCondition,
    deskripsi: '',
    lokasi: 'Gudang',
    foto_url: null as string | null,
};

export default function AdminBarang() {
    const [barang, setBarang] = useState<Barang[]>([]);
    const [filteredBarang, setFilteredBarang] = useState<Barang[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState(emptyBarang);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        fetchBarang();
    }, []);

    useEffect(() => {
        const filtered = barang.filter((item) =>
            item.nama_barang.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.kategori.toLowerCase().includes(searchQuery.toLowerCase())
        );
        setFilteredBarang(filtered);
    }, [searchQuery, barang]);

    const fetchBarang = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('barang')
                .select('*')
                .order('nama_barang');

            if (error) throw error;

            setBarang(data as Barang[]);
            setFilteredBarang(data as Barang[]);
        } catch (err: any) {
            console.error(err);
            toast.error('Gagal memuat data barang', {
                description: err.message,
            });
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async () => {
        if (!formData.nama_barang || !formData.kategori) {
            toast.error('Validasi gagal', {
                description: 'Nama barang dan kategori wajib diisi',
            });
            return;
        }

        setIsSubmitting(true);

        try {
            if (editingId) {
                const { error } = await supabase
                    .from('barang')
                    .update({
                        ...formData,
                        deskripsi: formData.deskripsi || null,
                        lokasi: formData.lokasi || 'Gudang',
                    })
                    .eq('id', editingId);

                if (error) throw error;

                toast.success('Barang diperbarui');
            } else {
                const { error } = await supabase.from('barang').insert({
                    ...formData,
                    deskripsi: formData.deskripsi || null,
                    lokasi: formData.lokasi || 'Gudang',
                });

                if (error) throw error;

                toast.success('Barang berhasil ditambahkan');
            }

            setDialogOpen(false);
            setFormData(emptyBarang);
            setEditingId(null);
            fetchBarang();
        } catch (err: any) {
            console.error(err);
            toast.error('Gagal menyimpan barang', {
                description: err.message,
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleEdit = (item: Barang) => {
        setFormData({
            nama_barang: item.nama_barang,
            kategori: item.kategori,
            stok: item.stok,
            kondisi: item.kondisi,
            deskripsi: item.deskripsi || '',
            lokasi: item.lokasi || 'Gudang',
            foto_url: item.foto_url,
        });
        setEditingId(item.id);
        setDialogOpen(true);
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Yakin ingin menghapus barang ini?')) return;

        try {
            const { error } = await supabase.from('barang').delete().eq('id', id);
            if (error) throw error;

            toast.success('Barang berhasil dihapus');
            fetchBarang();
        } catch (err: any) {
            console.error(err);
            toast.error('Gagal menghapus barang', {
                description: err.message,
            });
        }
    };

    return (
        <DashboardLayout>
            <div className="space-y-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold">Kelola Barang</h1>
                        <p className="text-muted-foreground">
                            Tambah, edit, atau hapus data barang
                        </p>
                    </div>

                    <div className="flex gap-3">
                        <div className="relative w-full sm:w-64">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Cari barang..."
                                className="pl-9"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>

                        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                            <DialogTrigger asChild>
                                <Button>
                                    <Plus className="mr-2 h-4 w-4" />
                                    Tambah Barang
                                </Button>
                            </DialogTrigger>

                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>
                                        {editingId ? 'Edit Barang' : 'Tambah Barang'}
                                    </DialogTitle>
                                    <DialogDescription>
                                        Isi informasi barang dengan benar
                                    </DialogDescription>
                                </DialogHeader>

                                <div className="space-y-4 max-h-[60vh] overflow-y-auto">
                                    <div>
                                        <Label>Foto Barang</Label>
                                        <PhotoUpload
                                            value={formData.foto_url}
                                            barangId={editingId || undefined}
                                            onChange={(url) =>
                                                setFormData({ ...formData, foto_url: url })
                                            }
                                        />
                                    </div>

                                    <div>
                                        <Label>Nama Barang</Label>
                                        <Input
                                            value={formData.nama_barang}
                                            onChange={(e) =>
                                                setFormData({
                                                    ...formData,
                                                    nama_barang: e.target.value,
                                                })
                                            }
                                        />
                                    </div>

                                    <div>
                                        <Label>Kategori</Label>
                                        <Input
                                            value={formData.kategori}
                                            onChange={(e) =>
                                                setFormData({
                                                    ...formData,
                                                    kategori: e.target.value,
                                                })
                                            }
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <Label>Stok</Label>
                                            <Input
                                                type="number"
                                                min={0}
                                                value={formData.stok}
                                                onChange={(e) =>
                                                    setFormData({
                                                        ...formData,
                                                        stok: Number(e.target.value),
                                                    })
                                                }
                                            />
                                        </div>

                                        <div>
                                            <Label>Kondisi</Label>
                                            <Select
                                                value={formData.kondisi}
                                                onValueChange={(v: ItemCondition) =>
                                                    setFormData({ ...formData, kondisi: v })
                                                }
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="baik">Baik</SelectItem>
                                                    <SelectItem value="cukup">Cukup</SelectItem>
                                                    <SelectItem value="rusak">Rusak</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>

                                    <div>
                                        <Label>Deskripsi</Label>
                                        <Textarea
                                            value={formData.deskripsi}
                                            onChange={(e) =>
                                                setFormData({
                                                    ...formData,
                                                    deskripsi: e.target.value,
                                                })
                                            }
                                        />
                                    </div>
                                </div>

                                <DialogFooter>
                                    <Button variant="outline" onClick={() => setDialogOpen(false)}>
                                        Batal
                                    </Button>
                                    <Button onClick={handleSubmit} disabled={isSubmitting}>
                                        {isSubmitting && (
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        )}
                                        Simpan
                                    </Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </div>
                </div>

                <Card>
                    <CardContent className="p-0">
                        {loading ? (
                            <div className="flex justify-center py-12">
                                <Loader2 className="h-8 w-8 animate-spin" />
                            </div>
                        ) : filteredBarang.length === 0 ? (
                            <div className="text-center py-12">
                                <Package className="mx-auto h-14 w-14 text-muted-foreground" />
                                <p className="mt-4 font-medium">Belum ada barang</p>
                            </div>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Foto</TableHead>
                                        <TableHead>Nama</TableHead>
                                        <TableHead>Kategori</TableHead>
                                        <TableHead>Stok</TableHead>
                                        <TableHead>Kondisi</TableHead>
                                        <TableHead>Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredBarang.map((item) => (
                                        <TableRow key={item.id}>
                                            <TableCell>
                                                {item.foto_url ? (
                                                    <img
                                                        src={item.foto_url}
                                                        className="h-10 w-10 rounded object-cover"
                                                    />
                                                ) : (
                                                    <ImageIcon className="h-5 w-5 text-muted-foreground" />
                                                )}
                                            </TableCell>
                                            <TableCell>{item.nama_barang}</TableCell>
                                            <TableCell>{item.kategori}</TableCell>
                                            <TableCell>{item.stok}</TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant="outline"
                                                    className={cn(
                                                        'capitalize',
                                                        kondisiStyles[item.kondisi]
                                                    )}
                                                >
                                                    {item.kondisi}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="flex gap-2">
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    onClick={() => handleEdit(item)}
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    className="text-destructive"
                                                    onClick={() => handleDelete(item.id)}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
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
