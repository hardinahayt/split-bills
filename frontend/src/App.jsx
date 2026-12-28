import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { clearSession, loadSession, saveSession } from './api.js';
import Shell from './components/Shell.jsx';
import GroupPage from './pages/GroupPage.jsx';
import GroupsPage from './pages/GroupsPage.jsx';
import LoginPage from './pages/LoginPage.jsx';

export default function App() {
  const [session, setSession] = useState(loadSession);

  function logIn(newSession) {
    saveSession(newSession);
    setSession(newSession);
  }

  function logOut() {
    clearSession();
    setSession(null);
  }

  useEffect(() => {
    window.addEventListener('session-expired', logOut);
    return () => window.removeEventListener('session-expired', logOut);
  }, []);

  // Tabs share one session. If another tab logs in or out, start again with the new one.
  useEffect(() => {
    const reload = () => window.location.reload();
    window.addEventListener('storage', reload);
    return () => window.removeEventListener('storage', reload);
  }, []);

  if (!session) return <LoginPage onLogIn={logIn} />;

  return (
    <Routes>
      <Route element={<Shell user={session.user} onLogOut={logOut} />}>
        <Route path="/" element={<GroupsPage />} />
        <Route path="/groups/:id" element={<GroupPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
