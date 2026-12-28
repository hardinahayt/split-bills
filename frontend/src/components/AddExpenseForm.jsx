import { useState } from 'react';
import { api } from '../api.js';
import { formatRupees, parseRupees } from '../money.js';
import { useSubmit } from '../useSubmit.js';

export default function AddExpenseForm({ group, user, onAdded }) {
  const [description, setDescription] = useState('');
  const [amountText, setAmountText] = useState('');
  const [paidBy, setPaidBy] = useState(user.id);
  const [success, setSuccess] = useState('');
  const { pending, error, submit } = useSubmit();

  async function handleSubmit(event) {
    event.preventDefault();
    setSuccess('');
    const amount = parseRupees(amountText);
    const added = await submit(async () => {
      if (amount === null) throw new Error('Enter an amount like 250 or 99.50.');
      await api.addExpense(group.id, { description, amount, paidBy });
    });
    if (!added) return;
    setSuccess(`${description.trim()} added, ${formatRupees(amount)}`);
    setDescription('');
    setAmountText('');
    onAdded();
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Add expense</h2>
      <label>
        What was it for?
        <input required maxLength={100} placeholder="Dinner" value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      <label>
        Amount (₹)
        <input required inputMode="decimal" placeholder="900.00" value={amountText} onChange={(e) => setAmountText(e.target.value)} />
      </label>
      <label>
        Paid by
        <select value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
          {group.members.map((member) => (
            <option key={member.id} value={member.id}>{member.name}</option>
          ))}
        </select>
      </label>
      <p className="muted">Split equally between all {group.members.length} members</p>
      {error && <p className="error" role="alert">{error}</p>}
      {success && <p className="success" role="status">{success}</p>}
      <button disabled={pending}>{pending ? 'Adding…' : 'Add expense'}</button>
    </form>
  );
}
