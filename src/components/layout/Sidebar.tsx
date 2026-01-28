import { Link, useLocation } from 'react-router-dom';
import {
    LayoutDashboard,
    Package,
    FileText,
    Users,
    LogOut,
    Sparkles,
    ClipboardList,
    Home
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

interface NavItem {
    label: string;
    href: string;
    icon: React.ElementType;
    adminOnly?: boolean;
}

const navItems: NavItem[] = [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Daftar Barang', href: '/barang', icon: Package },
    { label: 'Peminjaman', href: '/peminjaman', icon: ClipboardList },
    { label: 'AI Rekomendasi', href: '/ai-rekomendasi', icon: Sparkles },
    { label: 'Kelola Barang', href: '/admin/barang', icon: Package, adminOnly: true },
    { label: 'Persetujuan', href: '/admin/persetujuan', icon: FileText, adminOnly: true },
    { label: 'Kelola User', href: '/admin/users', icon: Users, adminOnly: true },
    { label: 'Laporan AI', href: '/admin/laporan', icon: Sparkles, adminOnly: true },
];

export function Sidebar() {
    const location = useLocation();
    const { role, profile, signOut } = useAuth();

    const filteredNavItems = navItems.filter(item =>
        !item.adminOnly || role === 'admin'
    );

    return (
        <aside className="fixed left-0 top-0 z-40 h-screen w-64 bg-sidebar text-sidebar-foreground">
            <div className="flex h-full flex-col">
                {/* Logo */}
                <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-6">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sidebar-primary">
                        <Home className="h-5 w-5 text-sidebar-primary-foreground" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-sm font-semibold">SiPinjam</span>
                        <span className="text-xs text-sidebar-foreground/60">Sekolah</span>
                    </div>
                </div>

                {/* Navigation */}
                <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
                    <div className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">
                        Menu Utama
                    </div>
                    {filteredNavItems.filter(item => !item.adminOnly).map((item) => (
                        <Link
                            key={item.href}
                            to={item.href}
                            className={cn(
                                'nav-item',
                                location.pathname === item.href && 'active'
                            )}
                        >
                            <item.icon className="h-5 w-5" />
                            <span>{item.label}</span>
                        </Link>
                    ))}

                    {role === 'admin' && (
                        <>
                            <div className="mb-2 mt-6 px-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">
                                Admin
                            </div>
                            {filteredNavItems.filter(item => item.adminOnly).map((item) => (
                                <Link
                                    key={item.href}
                                    to={item.href}
                                    className={cn(
                                        'nav-item',
                                        location.pathname === item.href && 'active'
                                    )}
                                >
                                    <item.icon className="h-5 w-5" />
                                    <span>{item.label}</span>
                                </Link>
                            ))}
                        </>
                    )}
                </nav>

                {/* User Profile */}
                <div className="border-t border-sidebar-border p-4">
                    <div className="flex items-center gap-3 rounded-lg bg-sidebar-accent/50 p-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sidebar-primary text-sidebar-primary-foreground font-medium">
                            {profile?.name?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="truncate text-sm font-medium">{profile?.name || 'User'}</p>
                            <p className="truncate text-xs text-sidebar-foreground/60 capitalize">{role || 'user'}</p>
                        </div>
                        <button
                            onClick={signOut}
                            className="rounded-lg p-2 text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors"
                            title="Logout"
                        >
                            <LogOut className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </div>
        </aside>
    );
}
