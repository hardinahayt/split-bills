import { formatRupees } from '../money.js';

// The green tile. The groups page uses it too, for the total of all groups.
export function MyBalance({ balance }) {
  if (balance === 0) return <div className="card main-stat"><dt>Your balance</dt><dd>Settled</dd></div>;
  return (
    <div className="card main-stat">
      <dt>{balance > 0 ? 'You get back' : 'You owe'}</dt>
      <dd className={balance > 0 ? 'gets' : 'owes'}>{formatRupees(Math.abs(balance))}</dd>
    </div>
  );
}

const sum = (numbers) => numbers.reduce((total, number) => total + number, 0);

// The three tiles at the top of a group.
export default function Summary({ group, user }) {
  const { expenses, members } = group;
  // My part of every expense in this group.
  const myShares = expenses.map((expense) => expense.shares.find((share) => share.userId === user.id).amount);

  return (
    <dl className="summary">
      <MyBalance balance={members.find((member) => member.id === user.id).balance} />
      <div className="card"><dt>Group spent</dt><dd>{formatRupees(sum(expenses.map((expense) => expense.amount)))}</dd></div>
      <div className="card"><dt>Your share</dt><dd>{formatRupees(sum(myShares))}</dd></div>
    </dl>
  );
}
