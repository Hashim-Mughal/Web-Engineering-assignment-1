import { createContext, useContext, useEffect } from 'react';
import { useLoad } from '../hooks/useLoad.js';
import { useAuth } from './AuthContext.jsx';

const CHECK_EVERY = 30_000;   // milliseconds

const NotificationsContext = createContext(null);
export const useNotifications = () => useContext(NotificationsContext);

// Shared by the header (unread count) and the notifications page. Only students have notifications.
export function NotificationsProvider({ children }) {
  const { user } = useAuth();
  const path = user?.role === 'student' ? '/notifications' : null;
  const notifications = useLoad(path);
  const { reload } = notifications;

  useEffect(() => {
    if (!path) return;
    const timer = setInterval(reload, CHECK_EVERY);
    return () => clearInterval(timer);
  }, [path, reload]);

  return <NotificationsContext.Provider value={notifications}>{children}</NotificationsContext.Provider>;
}
