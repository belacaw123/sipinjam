import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StarRatingProps {
    rating: number;
    size?: 'sm' | 'md' | 'lg';
    showValue?: boolean;
}

export function StarRating({ rating, size = 'sm', showValue = true }: StarRatingProps) {
    const sizeClasses = {
        sm: 'h-3 w-3',
        md: 'h-4 w-4',
        lg: 'h-5 w-5',
    };

    return (
        <div className="flex items-center gap-1">
            <div className="flex">
                {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                        key={star}
                        className={cn(
                            sizeClasses[size],
                            rating >= star
                                ? 'fill-yellow-400 text-yellow-400'
                                : rating >= star - 0.5
                                    ? 'fill-yellow-400/50 text-yellow-400'
                                    : 'text-muted-foreground/30'
                        )}
                    />
                ))}
            </div>
            {showValue && (
                <span className="text-sm text-muted-foreground ml-1">
                    ({rating.toFixed(1)})
                </span>
            )}
        </div>
    );
}
