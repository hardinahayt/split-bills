import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api.js';
import CreateGroupForm from '../components/CreateGroupForm.jsx';

export default function GroupsPage({ user }) {
  const [groups, setGroups] = useState(null);
  const [error, setError] = useState('');

  const loadGroups = useCallback(async () => {
    try {
      setGroups(await api.getGroups());
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  return (
    <div className="columns">
      <section>
        <h1>My groups</h1>
        {error && (
          <p className="error" role="alert">
            {error} <button type="button" className="link-button" onClick={loadGroups}>Try again</button>
          </p>
        )}
        {!groups && !error && <p className="muted">Loading groups…</p>}
        {groups?.length === 0 && <p className="muted">You are not in any group yet. Create one to start adding expenses.</p>}
        {groups?.length > 0 && (
          <ul className="rows">
            {groups.map((group) => (
              <li key={group.id}>
                <Link to={`/groups/${group.id}`} className="group-link">
                  <strong>{group.name}</strong>
                  <span className="muted">{group.members.map((member) => member.name).join(', ')}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <CreateGroupForm user={user} onCreated={loadGroups} />
    </div>
  );
}
