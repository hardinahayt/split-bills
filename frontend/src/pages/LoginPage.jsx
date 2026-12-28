import { useState } from 'react';
import { api } from '../api.js';
import { useSubmit } from '../useSubmit.js';

export default function LoginPage({ onLogIn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { pending, error, submit } = useSubmit();

  function handleSubmit(event) {
    event.preventDefault();
    submit(async () => onLogIn(await api.logIn(email, password)));
  }

  return (
    <main className="login">
      <h1>Split Bills</h1>
      <p className="muted">Log in to see who owes whom</p>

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

      <p className="login-demo">
        Demo accounts: amit@example.com, riya@example.com, karan@example.com.
        The password is demo1234 for all three.
      </p>
    </main>
  );
}
