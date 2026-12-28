import { useState } from 'react';
import { api } from '../api.js';
import { useSubmit } from '../useSubmit.js';

// The same users that "npm run db:setup" creates, so trying the app takes one click.
const DEMO_ACCOUNTS = [
  { name: 'Amit', email: 'amit@example.com' },
  { name: 'Riya', email: 'riya@example.com' },
  { name: 'Karan', email: 'karan@example.com' },
];
const DEMO_PASSWORD = 'demo1234';

export default function LoginPage({ onLogIn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { pending, error, submit } = useSubmit();

  function handleSubmit(event) {
    // Without this the browser would reload the whole page.
    event.preventDefault();
    submit(async () => onLogIn(await api.logIn(email, password)));
  }

  function fillDemo(demoEmail) {
    setEmail(demoEmail);
    setPassword(DEMO_PASSWORD);
  }

  return (
    <main className="login">
      <h1>Split Bills</h1>
      <p>Log in to see who owes whom</p>
      <div className="card">
        <form onSubmit={handleSubmit}>
          <label>
            Email
            <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label>
            Password
            <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button disabled={pending}>{pending ? 'Logging in…' : 'Log in'}</button>
        </form>
        <p className="muted demo-title">Fill in a demo account</p>
        <div className="demo-accounts">
          {DEMO_ACCOUNTS.map(({ name, email: demoEmail }) => (
            <button key={demoEmail} type="button" className="secondary" disabled={pending} onClick={() => fillDemo(demoEmail)}>
              {name}
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}
