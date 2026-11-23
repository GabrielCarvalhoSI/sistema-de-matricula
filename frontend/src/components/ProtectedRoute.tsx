import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type { Role } from '../types/auth';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRole: Role;
}

export function ProtectedRoute({ children, allowedRole }: ProtectedRouteProps) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== allowedRole) {
    const destino = user.role === 'SECRETARIA' ? '/secretaria' : '/aluno';
    return <Navigate to={destino} replace />;
  }

  return <>{children}</>;
}