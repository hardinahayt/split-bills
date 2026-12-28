// The round initial next to a name.
const COLORS = ['#1f6f5c', '#2f5d8a', '#a5563f', '#6b4a7d', '#94713a'];

// The colour comes from the user's id, so a person looks the same on every page.
export default function Avatar({ user }) {
  const color = COLORS[parseInt(user.id.slice(-1), 16) % COLORS.length];
  return <span className="avatar" style={{ background: color }} aria-hidden="true">{user.name[0]}</span>;
}
