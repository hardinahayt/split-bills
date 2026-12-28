import { useState } from 'react';
import { api } from '../api.js';
import { formatRupees, parseRupees } from '../money.js';
import { useSubmit } from '../useSubmit.js';

export default function SettleUp({ group, onSettled }) {
  const [success, setSuccess] = useState('');
  const nameOf = (id) => group.members.find((member) => member.id === id).name;

  if (group.expenses.length === 0) return null;

  function handlePaid(payment) {
    setSuccess(`${nameOf(payment.from)} paid ${nameOf(payment.to)} ${formatRupees(payment.amount)}`);
    onSettled();
  }

  return (
    <section>
      <h2>Settle up</h2>
      {group.suggestedPayments.length === 0 && <p className="muted">Everyone is settled</p>}
      <ul className="rows">
        {group.suggestedPayments.map((payment) => (
          <SuggestedPayment
            // The amount is part of the key so the input resets after a part payment.
            key={`${payment.from}-${payment.to}-${payment.amount}`}
            groupId={group.id}
            payment={payment}
            fromName={nameOf(payment.from)}
            toName={nameOf(payment.to)}
            onPaid={handlePaid}
          />
        ))}
      </ul>
      {success && <p className="success" role="status">{success}</p>}
    </section>
  );
}

function SuggestedPayment({ groupId, payment, fromName, toName, onPaid }) {
  const [open, setOpen] = useState(false);
  const [amountText, setAmountText] = useState((payment.amount / 100).toFixed(2));
  const { pending, error, submit } = useSubmit();

  function handleSubmit(event) {
    event.preventDefault();
    submit(async () => {
      const amount = parseRupees(amountText);
      if (amount === null) throw new Error('Enter an amount like 250 or 99.50.');
      onPaid(await api.addSettlement(groupId, { from: payment.from, to: payment.to, amount }));
    });
  }

  return (
    <li className="suggestion">
      <span>{fromName} pays {toName} <strong className="amount">{formatRupees(payment.amount)}</strong></span>
      {!open && <button type="button" className="link-button" onClick={() => setOpen(true)}>Record payment</button>}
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
