import { formatRupees } from '../money.js';
import Avatar from './Avatar.jsx';

// Plus means others owe this person, minus means this person owes.
function describe(balance) {
  if (balance > 0) return { text: 'gets back', className: 'gets' };
  if (balance < 0) return { text: 'owes', className: 'owes' };
  return { text: 'settled', className: 'muted' };
}

// Every member with a bar: red to the left if they owe, green to the right if they get back.
export default function Balances({ members, user }) {
  // The biggest balance gets the longest bar, and the others are drawn compared to it.
  const largest = Math.max(...members.map((member) => Math.abs(member.balance)));

  return (
    <section className="card">
      <h2>Balances</h2>
      <ul>
        {members.map((member) => {
          const { text, className } = describe(member.balance);
          // Each side of the zero line is half the width, so the largest balance is 50%.
          const width = largest === 0 ? 0 : (Math.abs(member.balance) / largest) * 50;
          return (
            <li key={member.id} className="balance">
              <Avatar user={member} />
              <span>{member.name}{member.id === user.id && ' (you)'}</span>
              <div className="bar" aria-hidden="true">
                <div className={className} style={{ width: `${width}%` }} />
              </div>
              <span className={`amount ${className}`}>
                {text} {member.balance !== 0 && <strong>{formatRupees(Math.abs(member.balance))}</strong>}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
