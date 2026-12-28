import { formatRupees } from '../money.js';

function describe(balance) {
  if (balance > 0) return { text: 'gets back', className: 'gets' };
  if (balance < 0) return { text: 'owes', className: 'owes' };
  return { text: 'settled', className: 'muted' };
}

export default function Balances({ members, user }) {
  return (
    <section>
      <h2>Balances</h2>
      <ul className="rows">
        {members.map((member) => {
          const { text, className } = describe(member.balance);
          return (
            <li key={member.id} className="balance">
              <span>{member.name}{member.id === user.id && ' (you)'}</span>
              <span className="muted">{text}</span>
              <span className={`amount ${className}`}>{formatRupees(Math.abs(member.balance))}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
