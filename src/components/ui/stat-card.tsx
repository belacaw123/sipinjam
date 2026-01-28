import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface StatCardProps {
    title: string;
    value: string | number;
    icon: ReactNode;
    description?: string;
    trend?: { value: number; isPositive: boolean };
    variant?: 'primary' | 'success' | 'warning' | 'purple';
}

const variantStyles = {
    primary: 'bg-primary/10 text-primary',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/10 text-warning',
    purple: 'bg-purple-500/10 text-purple-500',
};

export function StatCard({ title, value, icon, description, trend, variant = 'primary' }: StatCardProps) {
    return (
        <div className="stat-card animate-fade-in">
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-sm font-medium text-muted-foreground">{title}</p>
                    <p className="mt-2 text-3xl font-bold">{value}</p>
                    {description && (
                        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
                    )}
                    {trend && (
                        <p className={cn(
                            'mt-2 text-sm font-medium',
                            trend.isPositive ? 'text-success' : 'text-destructive'
                        )}>
                            {trend.isPositive ? '+' : ''}{trend.value}% dari bulan lalu
                        </p>
                    )}
                </div>
                <div className={cn('stat-card-icon', variantStyles[variant])}>
                    {icon}
                </div>
            </div>
        </div>
    );
}
