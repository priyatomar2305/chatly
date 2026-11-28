import { Navigate, Route, Routes } from 'react-router-dom';
import AuthPage from './pages/AuthPage';
import Chat from './pages/Chat';
import ProtectedRoute from './components/ProtectedRoute';
export default function App() {
  return <Routes><Route path="/" element={<Navigate to="/chat" replace/>}/><Route path="/login" element={<AuthPage mode="login"/>}/><Route path="/signup" element={<AuthPage mode="signup"/>}/><Route path="/chat" element={<ProtectedRoute><Chat/></ProtectedRoute>}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes>;
}
