import { useState } from 'react';
import { Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { supabase } from '@/integration/supabase/client';

interface ReviewFormProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    peminjamanId: string;
    revieweeId: string;
    reviewType: 'borrower_to_item' | 'admin_to_borrower';
    itemName?: string;
    onSuccess?: () => void;
}

export function ReviewForm({
    open,
    onOpenChange,
    peminjamanId,
    revieweeId,
    reviewType,
    itemName,
    onSuccess,
}: ReviewFormProps) {
    const { user } = useAuth();
    const [rating, setRating] = useState(0);
    const [hoveredRating, setHoveredRating] = useState(0);
    const [comment, setComment] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async () => {
        if (!user || rating === 0) return;

        setLoading(true);
        try {
            const { error } = await supabase.from('reviews').insert({
                peminjaman_id: peminjamanId,
                reviewer_id: user.id,
                reviewee_id: revieweeId,
                review_type: reviewType,
                rating,
                comment: comment.trim() || null,
            });

            if (error) throw error;

            toast.success('Review berhasil dikirim!');
            setRating(0);
            setComment('');
            onOpenChange(false);
            onSuccess?.();
        } catch (error) {
            console.error('Error submitting review:', error);
            toast.error('Gagal mengirim review');
        } finally {
            setLoading(false);
        }
    };

    const title = reviewType === 'borrower_to_item'
        ? `Beri Rating untuk ${itemName || 'Barang'}`
        : 'Beri Rating untuk Peminjam';

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>
                        Berikan penilaian dan komentar Anda
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6 py-4">
                    {/* Star Rating */}
                    <div className="flex flex-col items-center gap-2">
                        <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star}
                                    type="button"
                                    className="p-1 transition-transform hover:scale-110"
                                    onMouseEnter={() => setHoveredRating(star)}
                                    onMouseLeave={() => setHoveredRating(0)}
                                    onClick={() => setRating(star)}
                                >
                                    <Star
                                        className={cn(
                                            'h-8 w-8 transition-colors',
                                            (hoveredRating || rating) >= star
                                                ? 'fill-yellow-400 text-yellow-400'
                                                : 'text-muted-foreground'
                                        )}
                                    />
                                </button>
                            ))}
                        </div>
                        <p className="text-sm text-muted-foreground">
                            {rating === 0 ? 'Pilih rating' : `${rating} dari 5 bintang`}
                        </p>
                    </div>

                    {/* Comment */}
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Komentar (opsional)</label>
                        <Textarea
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder="Tulis komentar Anda..."
                            rows={4}
                        />
                    </div>

                    <Button
                        className="w-full"
                        onClick={handleSubmit}
                        disabled={rating === 0 || loading}
                    >
                        {loading ? 'Mengirim...' : 'Kirim Review'}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
