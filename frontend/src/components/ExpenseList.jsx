import { formatRupees } from '../money.js';

const formatDate = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export default function ExpenseList({ group, user }) {
  const nameOf = (id) => group.members.find((member) => member.id === id).name;

  return (
    <>
      <section>
        <h2>Expenses</h2>
        {group.expenses.length === 0 && <p className="muted">No expenses yet</p>}
        <ul className="ledger">
          {group.expenses.map((expense) => (
            <li key={expense.id}>
              <time dateTime={expense.createdAt}>{formatDate(expense.createdAt)}</time>
              <div>
                {expense.description}
                <small>
                  {nameOf(expense.paidBy)} paid, your share{' '}
                  {formatRupees(expense.shares.find((share) => share.userId === user.id).amount)}
                </small>
              </div>
              <span className="amount">{formatRupees(expense.amount)}</span>
            </li>
          ))}
        </ul>
      </section>

      {group.settlements.length > 0 && (
        <section>
          <h2>Payments</h2>
          <ul className="ledger">
            {group.settlements.map((payment) => (
              <li key={payment.id}>
                <time dateTime={payment.createdAt}>{formatDate(payment.createdAt)}</time>
                <div>{nameOf(payment.from)} paid {nameOf(payment.to)}</div>
                <span className="amount">{formatRupees(payment.amount)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
