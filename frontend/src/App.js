import './App.css';
import ChatPage from './ChatPage';
import VideoProcessingPage from './VideoProcessingPage';
import ProfilePage from './components/ProfilePage';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import SignIn from './components/SignIn';
import SignUp from './components/SignUp';
import AdminDashboard from './components/AdminDashboard';
import ResetPassword from './components/ResetPassword';
import ChangePassword from './components/ChangePassword';
import withAuth from './utils/withauth';
import ErrorBoundary from './components/ErrorBoundary';


const AdminDashboardProtected = withAuth(AdminDashboard, ['admin']);
const VideoProcessingPageProtected = withAuth(VideoProcessingPage, ['admin', 'user']);

function UnauthorizedPage() {
  return (
    <div style={{ padding: '2rem', textAlign: 'center' }}>
      Accès non autorisé
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route path="/admin" element={<AdminDashboardProtected />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/change-password" element={<ChangePassword />} />
          <Route path="/dashboard" element={<VideoProcessingPageProtected />} />
          <Route path="/analysis" element={<VideoProcessingPageProtected />} />
          <Route path="/processing" element={<Navigate to="/analysis" replace />} />
          <Route path="/video-processing" element={<Navigate to="/processing" replace />} />
          <Route path="/chatpage" element={<ChatPage />} />
          <Route path="/profile" element={<ProfilePage />} />

        </Routes>
      </Router>
    </ErrorBoundary>
  );
}

export default App;
