import { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Shield, ShieldAlert, ShieldCheck, Loader2 } from 'lucide-react';

import { cn } from '@/lib/utils';
import { supabase } from '@/integration/supabase/client';

interface BorrowerRiskBadgeProps {
    userId: string;
    showTooltip?: boolean;
}

interface RiskPrediction {
    risk_level: 'low' | 'medium' | 'high';
    confidence: number;
    reason: string;
}

export function BorrowerRiskBadge({ userId, showTooltip = true }: BorrowerRiskBadgeProps) {
    const [prediction, setPrediction] = useState<RiskPrediction | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchRisk = async () => {
            try {
                const { data, error } = await supabase.functions.invoke('ai-enhanced', {
                    body: { action: 'predict_risk', userId },
                });

                if (!error && data) {
                    setPrediction(data);
                }
            } catch (error) {
                console.error('Error fetching risk prediction:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchRisk();
    }, [userId]);

    if (loading) {
        return <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />;
    }

    if (!prediction) return null;

    const config = {
        low: {
            icon: ShieldCheck,
            label: 'Risiko Rendah',
            variant: 'default' as const,
            className: 'bg-green-500/10 text-green-600 border-green-500/20',
        },
        medium: {
            icon: Shield,
            label: 'Risiko Sedang',
            variant: 'secondary' as const,
            className: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20',
        },
        high: {
            icon: ShieldAlert,
            label: 'Risiko Tinggi',
            variant: 'destructive' as const,
            className: 'bg-red-500/10 text-red-600 border-red-500/20',
        },
    };

    const { icon: Icon, label, className } = config[prediction.risk_level];

    const badge = (
        <Badge variant="outline" className={cn('gap-1', className)}>
            <Icon className="h-3 w-3" />
            {label}
        </Badge>
    );

    if (!showTooltip) return badge;

    return (
        <Tooltip>
            <TooltipTrigger asChild>{badge}</TooltipTrigger>
            <TooltipContent className="max-w-xs">
                <p className="text-sm">{prediction.reason}</p>
                <p className="text-xs text-muted-foreground mt-1">
                    Kepercayaan: {Math.round(prediction.confidence * 100)}%
                </p>
            </TooltipContent>
        </Tooltip>
    );
}
