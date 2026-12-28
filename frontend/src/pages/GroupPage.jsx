import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router';
import { api } from '../api.js';
import AddExpenseForm from '../components/AddExpenseForm.jsx';
import Balances from '../components/Balances.jsx';
import ExpenseList from '../components/ExpenseList.jsx';
import SettleUp from '../components/SettleUp.jsx';
import Summary from '../components/Summary.jsx';

// The key gives every group a fresh page, so nothing from the last group is left over.
export default function GroupPage() {
  const { id } = useParams();
  return <GroupDetails key={id} id={id} />;
}

function GroupDetails({ id }) {
  const { user } = useOutletContext();
  const [group, setGroup] = useState(null);
  const [error, setError] = useState('');

  // Runs when the page opens, and again after every new expense or payment.
  const loadGroup = useCallback(async () => {
    setError('');
    try {
      setGroup(await api.getGroup(id));
    } catch (err) {
      setError(err.message);
    }
  }, [id]);

  useEffect(() => {
    loadGroup();
  }, [loadGroup]);

  return (
    <div className="page">
      <Link to="/" className="back">← My groups</Link>
      {error && (
        <p className="error" role="alert">
          {error} <button type="button" className="link-button" onClick={loadGroup}>Try again</button>
        </p>
      )}
      {!group && !error && <p className="muted">Loading group…</p>}
      {group && (
        <>
          <h1>{group.name}</h1>
          <p className="muted">{group.members.map((member) => member.name).join(', ')}</p>
          <Summary group={group} user={user} />
          <div className="group-layout">
            <AddExpenseForm group={group} user={user} onAdded={loadGroup} />
            <div className="side">
              <Balances members={group.members} user={user} />
              <SettleUp group={group} onSettled={loadGroup} />
            </div>
            <ExpenseList group={group} user={user} />
          </div>
        </>
      )}
    </div>
  );
}
