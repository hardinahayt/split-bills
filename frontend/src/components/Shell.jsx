import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { api } from '../api.js';
import Avatar from './Avatar.jsx';

// The frame around every page after login: the sidebar, and the open page in <Outlet>.
export default function Shell({ user, onLogOut }) {
  // null means "still loading", an empty list means "no groups yet".
  const [groups, setGroups] = useState(null);
  const [error, setError] = useState('');
  const { pathname } = useLocation();

  // useCallback keeps this the same function between renders, so the effect below
  // does not run again and again.
  const loadGroups = useCallback(async () => {
    setError('');
    try {
      setGroups(await api.getGroups());
    } catch (err) {
      setError(err.message);
    }
  }, []);

  // Load again when the page changes, because balances may have changed since.
  useEffect(() => {
    loadGroups();
  }, [loadGroups, pathname]);

  return (
    <div className="shell">
      <aside className="sidebar">
        <NavLink to="/" className="brand">Split Bills</NavLink>
        <nav>
          <NavLink to="/">All groups</NavLink>
          {groups?.map((group) => (
            <NavLink key={group.id} to={`/groups/${group.id}`}>{group.name}</NavLink>
          ))}
        </nav>
        <div className="account">
          <Avatar user={user} />
          <span>{user.name}</span>
          <button type="button" onClick={onLogOut}>Log out</button>
        </div>
      </aside>
      <main>
        {/* The pages read these with useOutletContext(). */}
        <Outlet context={{ user, groups, error, loadGroups }} />
      </main>
    </div>
  );
}
