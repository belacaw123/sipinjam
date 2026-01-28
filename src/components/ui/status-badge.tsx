import { cn } from '@/lib/utils';
import { Badge } from './badge';

type LoanStatus = 'pending' | 'approved' | 'rejected' | 'returned';

const statusConfig: Record<LoanStatus, { label: string; className: string }> = {
    pending: { label: 'Menunggu', className: 'status-pending' },
    approved: { label: 'Disetujui', className: 'status-approved' },
    rejected: { label: 'Ditolak', className: 'status-rejected' },
    returned: { label: 'Dikembalikan', className: 'status-returned' },
};

interface StatusBadgeProps {
    status: LoanStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
    const config = statusConfig[status];

    return (
        <Badge variant="outline" className={cn('border', config.className)}>
            {config.label}
        </Badge>
    );
}
