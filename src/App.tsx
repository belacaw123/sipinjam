// import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import AdminPersetujuan from "./pages/admin/AdminPersetujuan";
import AdminUsers from "./pages/admin/AdminUsers";
import AIRekomendasi from "./pages/AIRekomendasi";
import DaftarBarang from "./pages/DaftarBarang";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import Peminjaman from "./pages/Peminjaman";
import Register from "./pages/Register";
import AdminBarang from "./pages/admin/AdminBarang";
import AdminLaporan from "./pages/admin/AdminLaporan";



const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>

      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/barang" element={<ProtectedRoute><DaftarBarang /></ProtectedRoute>} />
            <Route path="/peminjaman" element={<ProtectedRoute><Peminjaman /></ProtectedRoute>} />
            <Route path="/ai-rekomendasi" element={<ProtectedRoute><AIRekomendasi /></ProtectedRoute>} />
            <Route path="/admin/barang" element={<ProtectedRoute requiredRole="admin"><AdminBarang /></ProtectedRoute>} />
            <Route path="/admin/persetujuan" element={<ProtectedRoute requiredRole="admin"><AdminPersetujuan /></ProtectedRoute>} />
            <Route path="/admin/users" element={<ProtectedRoute requiredRole="admin"><AdminUsers /></ProtectedRoute>} />
            <Route path="/admin/laporan" element={<ProtectedRoute requiredRole="admin"><AdminLaporan /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
