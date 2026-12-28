import { formatRupees } from '../money.js';
import Avatar from './Avatar.jsx';

const formatDate = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export default function ExpenseList({ group, user }) {
  const memberOf = (id) => group.members.find((member) => member.id === id);
  const myShare = (expense) => expense.shares.find((share) => share.userId === user.id).amount;

  return (
    <section className="card">
      <h2>Expenses</h2>
      {group.expenses.length === 0 && <p className="muted">No expenses yet. Add the first one above.</p>}
      <ul className="entries">
        {group.expenses.map((expense) => (
          <li key={expense.id}>
            <Avatar user={memberOf(expense.paidBy)} />
            <span>
              {expense.description}
              <small>{memberOf(expense.paidBy).name} paid, {formatDate(expense.createdAt)}</small>
            </span>
            <span className="amount">
              {formatRupees(expense.amount)}
              <small>your share {formatRupees(myShare(expense))}</small>
            </span>
          </li>
        ))}
      </ul>

      {group.settlements.length > 0 && (
        <>
          <h2 className="payments-title">Payments</h2>
          <ul className="entries">
            {group.settlements.map((payment) => (
              <li key={payment.id}>
                <Avatar user={memberOf(payment.from)} />
                <span>
                  {memberOf(payment.from).name} paid {memberOf(payment.to).name}
                  <small>{formatDate(payment.createdAt)}</small>
                </span>
                <span className="amount">{formatRupees(payment.amount)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
