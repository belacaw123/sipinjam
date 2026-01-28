
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { StarRating } from '@/components/reviews/StarRating';
import { AspectRatio } from '@/components/ui/aspect-ratio';
import { Package, MapPin, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';

type ItemCondition = 'baik' | 'cukup' | 'rusak';

interface ItemCardProps {
    id: string;
    nama_barang: string;
    kategori: string;
    stok: number;
    kondisi: ItemCondition;
    deskripsi: string | null;
    lokasi?: string | null;
    foto_url?: string | null;
    averageRating?: number;
    onPinjam: () => void;
    disabled?: boolean;
}

const kondisiConfig: Record<ItemCondition, { label: string; className: string }> = {
    baik: { label: 'Baik', className: 'bg-success/10 text-success border-success/20' },
    cukup: { label: 'Cukup', className: 'bg-warning/10 text-warning border-warning/20' },
    rusak: { label: 'Rusak', className: 'bg-destructive/10 text-destructive border-destructive/20' },
};

export function ItemCard({
    id,
    nama_barang,
    kategori,
    stok,
    kondisi,
    deskripsi,
    lokasi,
    foto_url,
    averageRating,
    onPinjam,
    disabled,
}: ItemCardProps) {
    const navigate = useNavigate();
    const isAvailable = stok > 0 && kondisi !== 'rusak';
    const kondisiInfo = kondisiConfig[kondisi];

    return (
        <Card className="animate-fade-in overflow-hidden group hover:shadow-lg transition-all duration-300">
            {/* Item Photo */}
            <div className="relative overflow-hidden bg-muted">
                <AspectRatio ratio={4 / 3}>
                    {foto_url ? (
                        <img
                            src={foto_url}
                            alt={nama_barang}
                            className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300"
                        />
                    ) : (
                        <div className="flex items-center justify-center w-full h-full bg-gradient-to-br from-muted to-muted/50">
                            <Package className="h-16 w-16 text-muted-foreground/30" />
                        </div>
                    )}
                </AspectRatio>

                {/* Status Badge Overlay */}
                <div className="absolute top-3 left-3">
                    <Badge
                        variant={isAvailable ? "default" : "secondary"}
                        className={cn(
                            "shadow-sm",
                            isAvailable
                                ? "bg-success text-success-foreground"
                                : "bg-muted text-muted-foreground"
                        )}
                    >
                        {isAvailable ? 'Tersedia' : 'Tidak Tersedia'}
                    </Badge>
                </div>

                {/* Kondisi Badge Overlay */}
                <div className="absolute top-3 right-3">
                    <Badge variant="outline" className={cn('border shadow-sm bg-background/80 backdrop-blur-sm', kondisiInfo.className)}>
                        {kondisiInfo.label}
                    </Badge>
                </div>
            </div>

            <CardContent className="p-4 space-y-3">
                {/* Name & Category */}
                <div>
                    <h3 className="font-semibold text-lg line-clamp-1">{nama_barang}</h3>
                    <p className="text-sm text-muted-foreground">{kategori}</p>
                </div>

                {/* Description */}
                {deskripsi && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                        {deskripsi}
                    </p>
                )}

                {/* Rating */}
                {averageRating && averageRating > 0 && (
                    <StarRating rating={averageRating} size="sm" />
                )}

                {/* Location & Stock */}
                <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                        <MapPin className="h-4 w-4" />
                        <span>{lokasi || 'Gudang'}</span>
                    </div>
                    <span className="text-muted-foreground">
                        Stok: <span className="font-semibold text-foreground">{stok}</span>
                    </span>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 pt-2">
                    <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => navigate(`/barang/${id}`)}
                    >
                        <Eye className="h-4 w-4 mr-1.5" />
                        Detail
                    </Button>
                    <Button
                        size="sm"
                        className="flex-1"
                        disabled={disabled || !isAvailable}
                        onClick={onPinjam}
                    >
                        Pinjam
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
