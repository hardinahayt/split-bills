import { useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router';
import { clearSession, loadSession, saveSession } from './api.js';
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

  if (!session) return <LoginPage onLogIn={logIn} />;

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">Split Bills</Link>
        <span className="topbar-user">{session.user.name}</span>
        <button type="button" className="link-button" onClick={logOut}>Log out</button>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<GroupsPage user={session.user} />} />
          <Route path="/groups/:id" element={<GroupPage user={session.user} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
