import { Link, useOutletContext } from 'react-router';
import Avatar from '../components/Avatar.jsx';
import CreateGroupForm from '../components/CreateGroupForm.jsx';
import { MyBalance } from '../components/Summary.jsx';
import { formatRupees } from '../money.js';

// The right side of each row: what I owe or get back in that group.
function GroupBalance({ balance }) {
  if (balance === 0) return <span className="group-balance muted">settled</span>;
  return (
    <span className="group-balance">
      <small>{balance > 0 ? 'you get back' : 'you owe'}</small>
      <strong className={`amount ${balance > 0 ? 'gets' : 'owes'}`}>{formatRupees(Math.abs(balance))}</strong>
    </span>
  );
}

// The groups are loaded in Shell.jsx, because the sidebar needs them too.
export default function GroupsPage() {
  const { user, groups, error, loadGroups } = useOutletContext();

  return (
    <div className="page">
      <h1>My groups</h1>
      {groups?.length > 0 && (
        <dl className="summary">
          {/* My balance over all groups together. */}
          <MyBalance balance={groups.reduce((total, group) => total + group.balance, 0)} />
          <div className="card"><dt>Groups</dt><dd>{groups.length}</dd></div>
        </dl>
      )}
      <div className="groups-layout">
        <section className="card">
          <h2>All groups</h2>
          {error && (
            <p className="error" role="alert">
              {error} <button type="button" className="link-button" onClick={loadGroups}>Try again</button>
            </p>
          )}
          {!groups && !error && <p className="muted">Loading groups…</p>}
          {groups?.length === 0 && (
            <p className="muted">You are not in any group yet. Create one to start adding expenses.</p>
          )}
          <ul className="groups">
            {groups?.map((group) => (
              <li key={group.id}>
                <Link to={`/groups/${group.id}`}>
                  <span className="avatars">
                    {group.members.map((member) => <Avatar key={member.id} user={member} />)}
                  </span>
                  <span>
                    <strong>{group.name}</strong>
                    <small>{group.members.map((member) => member.name).join(', ')}</small>
                  </span>
                  <GroupBalance balance={group.balance} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <CreateGroupForm user={user} onCreated={loadGroups} />
      </div>
    </div>
  );
}
