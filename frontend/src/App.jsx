import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { clearSession, loadSession, saveSession } from './api.js';
import Shell from './components/Shell.jsx';
import GroupPage from './pages/GroupPage.jsx';
import GroupsPage from './pages/GroupsPage.jsx';
import LoginPage from './pages/LoginPage.jsx';

// Decides what to show: the login page, or the app if someone is logged in.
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
    // api.js sends this event when the backend says the token is no longer valid.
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
      {/* Shell draws the sidebar, and the matching page below is shown inside it. */}
      <Route element={<Shell user={session.user} onLogOut={logOut} />}>
        <Route path="/" element={<GroupsPage />} />
        <Route path="/groups/:id" element={<GroupPage />} />
        {/* Any unknown address goes back to the groups page. */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
