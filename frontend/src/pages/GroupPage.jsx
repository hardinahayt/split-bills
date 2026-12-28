import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../api.js';
import AddExpenseForm from '../components/AddExpenseForm.jsx';
import Balances from '../components/Balances.jsx';
import ExpenseList from '../components/ExpenseList.jsx';
import SettleUp from '../components/SettleUp.jsx';

export default function GroupPage({ user }) {
  const { id } = useParams();
  const [group, setGroup] = useState(null);
  const [error, setError] = useState('');

  const loadGroup = useCallback(async () => {
    try {
      setGroup(await api.getGroup(id));
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, [id]);

  useEffect(() => {
    loadGroup();
  }, [loadGroup]);

  return (
    <>
      <Link to="/" className="back">My groups</Link>
      {error && (
        <p className="error" role="alert">
          {error} <button type="button" className="link-button" onClick={loadGroup}>Try again</button>
        </p>
      )}
      {!group && !error && <p className="muted">Loading group…</p>}
      {group && (
        <>
          <h1>{group.name}</h1>
          <div className="columns">
            <div>
              <Balances members={group.members} user={user} />
              <SettleUp group={group} onSettled={loadGroup} />
            </div>
            <AddExpenseForm group={group} user={user} onAdded={loadGroup} />
            <div>
              <ExpenseList group={group} user={user} />
            </div>
          </div>
        </>
      )}
    </>
  );
}
