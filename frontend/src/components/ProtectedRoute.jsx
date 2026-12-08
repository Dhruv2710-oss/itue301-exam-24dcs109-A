import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { token, customer, role } = useAuth();

  if (!token || !customer) {
    return <Navigate to="/" replace />;
  }

  const effectiveRole = role || customer.role;
  if (allowedRoles && !allowedRoles.includes(effectiveRole)) {
    return <Navigate to="/my-parcels" replace />;
  }

  return children;
}
