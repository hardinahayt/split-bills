import { useState } from 'react';
import { api } from '../api.js';
import { formatRupees, parseRupees } from '../money.js';
import { useSubmit } from '../useSubmit.js';
import Avatar from './Avatar.jsx';

// Shows who should pay whom. The backend works out these suggestions.
export default function SettleUp({ group, onSettled }) {
  const [success, setSuccess] = useState('');
  const memberOf = (id) => group.members.find((member) => member.id === id);

  function handlePaid(payment) {
    setSuccess(`${memberOf(payment.from).name} paid ${memberOf(payment.to).name} ${formatRupees(payment.amount)}`);
    onSettled();
  }

  return (
    <section className="card">
      <h2>Settle up</h2>
      {group.suggestedPayments.length === 0 && <p className="muted">Nobody owes anything</p>}
      <ul>
        {group.suggestedPayments.map((payment) => (
          <SuggestedPayment
            // The amount is part of the key so the input resets after a part payment.
            key={`${payment.from}-${payment.to}-${payment.amount}`}
            groupId={group.id}
            payment={payment}
            from={memberOf(payment.from)}
            to={memberOf(payment.to)}
            onPaid={handlePaid}
          />
        ))}
      </ul>
      {success && <p className="success" role="status">{success}</p>}
    </section>
  );
}

// One suggestion. "Settle" opens a small form with the full amount filled in, which
// can be lowered if only a part was paid.
function SuggestedPayment({ groupId, payment, from, to, onPaid }) {
  const [open, setOpen] = useState(false);
  const [amountText, setAmountText] = useState((payment.amount / 100).toFixed(2));
  const { pending, error, submit } = useSubmit();

  function handleSubmit(event) {
    event.preventDefault();
    submit(async () => {
      const amount = parseRupees(amountText);
      if (amount === null) throw new Error('Enter an amount like 250 or 99.50.');
      onPaid(await api.addSettlement(groupId, { from: payment.from, to: payment.to, amount }));
      // Close the form, so the same payment can't be saved again while the group reloads.
      setOpen(false);
    });
  }

  return (
    <li className="suggestion">
      <Avatar user={from} />
      <span>
        {from.name} pays {to.name}
        <strong className="amount">{formatRupees(payment.amount)}</strong>
      </span>
      {!open && <button type="button" className="secondary" onClick={() => setOpen(true)}>Settle</button>}
      {open && (
        <form className="settle-form" onSubmit={handleSubmit}>
          <label>
            Amount paid (₹)
            <input inputMode="decimal" required autoFocus value={amountText} onChange={(e) => setAmountText(e.target.value)} />
          </label>
          <button disabled={pending}>{pending ? 'Saving…' : 'Save'}</button>
          <button type="button" className="link-button" disabled={pending} onClick={() => setOpen(false)}>Cancel</button>
          {error && <p className="error" role="alert">{error}</p>}
        </form>
      )}
    </li>
  );
}
