import { useState, useEffect } from 'react';
import { Clock, Sparkles, Loader2 } from 'lucide-react';

import { cn } from '@/lib/utils';
import { supabase } from '@/integration/supabase/client';

interface DurationEstimateProps {
    barangId: string;
    onSelect?: (days: number) => void;
    className?: string;
}

interface DurationPrediction {
    recommended_days: number;
    min_days: number;
    max_days: number;
    reason: string;
}

export function DurationEstimate({ barangId, onSelect, className }: DurationEstimateProps) {
    const [prediction, setPrediction] = useState<DurationPrediction | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchEstimate = async () => {
            try {
                const { data, error } = await supabase.functions.invoke('ai-enhanced', {
                    body: { action: 'estimate_duration', barangId },
                });

                if (!error && data) {
                    setPrediction(data);
                }
            } catch (error) {
                console.error('Error fetching duration estimate:', error);
            } finally {
                setLoading(false);
            }
        };

        if (barangId) {
            fetchEstimate();
        }
    }, [barangId]);

    if (loading) {
        return (
            <div className={cn('flex items-center gap-2 text-sm text-muted-foreground', className)}>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Menghitung estimasi...</span>
            </div>
        );
    }

    if (!prediction) return null;

    return (
        <div className={cn('rounded-lg border bg-primary/5 p-3', className)}>
            <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">Rekomendasi AI</span>
            </div>

            <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-primary" />
                    <div>
                        <p className="text-lg font-bold">{prediction.recommended_days} hari</p>
                        <p className="text-xs text-muted-foreground">
                            Rentang: {prediction.min_days}-{prediction.max_days} hari
                        </p>
                    </div>
                </div>

                {onSelect && (
                    <button
                        type="button"
                        onClick={() => onSelect(prediction.recommended_days)}
                        className="ml-auto text-sm text-primary hover:underline"
                    >
                        Gunakan
                    </button>
                )}
            </div>

            <p className="text-xs text-muted-foreground mt-2">{prediction.reason}</p>
        </div>
    );
}
