import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import { AlunoPage } from './pages/AlunoPage';
import { LoginPage } from './pages/LoginPage';
import { SecretariaPage } from './pages/SecretariaPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/secretaria"
            element={
              <ProtectedRoute allowedRole="SECRETARIA">
                <SecretariaPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/aluno"
            element={
              <ProtectedRoute allowedRole="ALUNO">
                <AlunoPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;