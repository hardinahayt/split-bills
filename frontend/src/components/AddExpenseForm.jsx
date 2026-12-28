import { useState } from 'react';
import { api } from '../api.js';
import { describeShare, formatRupees, parseRupees } from '../money.js';
import { useSubmit } from '../useSubmit.js';
import Avatar from './Avatar.jsx';

export default function AddExpenseForm({ group, user, onAdded }) {
  const [description, setDescription] = useState('');
  const [amountText, setAmountText] = useState('');
  // Most of the time you add what you paid yourself, so start with that.
  const [paidBy, setPaidBy] = useState(user.id);
  const [success, setSuccess] = useState('');
  const { pending, error, submit } = useSubmit();

  // In paise, or null while the text is not a proper amount.
  const amount = parseRupees(amountText);

  async function handleSubmit(event) {
    event.preventDefault();
    setSuccess('');
    const added = await submit(async () => {
      if (amount === null) throw new Error('Enter an amount like 250 or 99.50.');
      await api.addExpense(group.id, { description, amount, paidBy });
    });
    // If it failed, keep what was typed so the user can fix it.
    if (!added) return;
    setSuccess(`${description.trim()} added, ${formatRupees(amount)}`);
    setDescription('');
    setAmountText('');
    // Tells the group page to load again, which updates the balances and the list.
    onAdded();
  }

  return (
    <form className="card add-expense" onSubmit={handleSubmit}>
      <h2>Add expense</h2>
      <label>
        Amount (₹)
        <input required inputMode="decimal" placeholder="0.00" value={amountText} onChange={(e) => setAmountText(e.target.value)} />
      </label>
      <label>
        What was it for?
        <input required maxLength={100} placeholder="Dinner" value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      <fieldset>
        <legend>Paid by</legend>
        <div className="people">
          {group.members.map((member) => (
            <label key={member.id} className="person-choice">
              <input type="radio" name="paidBy" checked={paidBy === member.id} onChange={() => setPaidBy(member.id)} />
              <Avatar user={member} /> {member.name}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="form-end">
        <p className="muted">
          Split between {group.members.length}
          {/* Shows the share while you are still typing. */}
          {amount > 0 && <>, <strong className="amount">{describeShare(amount, group.members.length)}</strong></>}
        </p>
        <button disabled={pending}>{pending ? 'Adding…' : 'Add expense'}</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {success && <p className="success" role="status">{success}</p>}
    </form>
  );
}
