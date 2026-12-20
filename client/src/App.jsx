import { Navigate, Route, Routes } from 'react-router-dom';
import Header from './components/Header.jsx';
import StatusMessage from './components/StatusMessage.jsx';
import { useAuth } from './context/AuthContext.jsx';
import AdminPage from './pages/AdminPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';
import PublicPage from './pages/PublicPage.jsx';
import StaffPage from './pages/StaffPage.jsx';
import StudentPage from './pages/StudentPage.jsx';

// Shows a page only to logged-in users. The API repeats this check on every request.
function Private({ children }) {
  const { user, checking, error, checkSession } = useAuth();
  if (checking) return <StatusMessage kind="loading">Checking your session...</StatusMessage>;
  if (error) return <StatusMessage kind="error" onRetry={checkSession}>{error}</StatusMessage>;
  return user ? children : <Navigate to="/login" replace />;
}

const DASHBOARDS = { student: StudentPage, staff: StaffPage, admin: AdminPage };

function Dashboard() {
  const Page = DASHBOARDS[useAuth().user.role];
  return <Page />;
}

export default function App() {
  return (
    <>
      <a className="skip" href="#main">Skip to main content</a>
      <Header />
      <p className="banner" role="note">
        Class demo. Enter fictional information only. Reports are stored in a demo database.
      </p>
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Private><Dashboard /></Private>} />
          <Route path="/notifications" element={<Private><NotificationsPage /></Private>} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/public" element={<PublicPage />} />
          <Route path="*" element={<StatusMessage kind="empty">This page does not exist.</StatusMessage>} />
        </Routes>
      </main>
      <footer className="site-footer">
        <p>CS-344 Web Engineering, Assignment 3. React in the browser, Express and MongoDB on the server.</p>
      </footer>
    </>
  );
}
