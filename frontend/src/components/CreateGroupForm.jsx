import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useSubmit } from '../useSubmit.js';

export default function CreateGroupForm({ user, onCreated }) {
  const [users, setUsers] = useState([]);
  const [usersError, setUsersError] = useState('');
  const [name, setName] = useState('');
  const [memberIds, setMemberIds] = useState([]);
  const [success, setSuccess] = useState('');
  const { pending, error, submit } = useSubmit();

  useEffect(() => {
    api.getUsers().then(setUsers, (err) => setUsersError(err.message));
  }, []);

  const otherUsers = users.filter((other) => other.id !== user.id);

  function toggleMember(id) {
    setMemberIds((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSuccess('');
    const created = await submit(() => api.createGroup({ name, memberIds }));
    if (!created) return;
    setSuccess(`${name.trim()} created`);
    setName('');
    setMemberIds([]);
    onCreated();
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Create group</h2>
      <label>
        Group name
        <input required maxLength={60} placeholder="Goa Trip" value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <fieldset>
        <legend>Members</legend>
        <label className="checkbox">
          <input type="checkbox" checked disabled /> {user.name} (you)
        </label>
        {otherUsers.map((other) => (
          <label key={other.id} className="checkbox">
            <input type="checkbox" checked={memberIds.includes(other.id)} onChange={() => toggleMember(other.id)} />
            {other.name}
          </label>
        ))}
      </fieldset>
      {(error || usersError) && <p className="error" role="alert">{error || usersError}</p>}
      {success && <p className="success" role="status">{success}</p>}
      <button disabled={pending || memberIds.length === 0}>{pending ? 'Creating…' : 'Create group'}</button>
    </form>
  );
}
