import { useState } from 'react';

// The state every form needs: is a request running, and what went wrong.
// submit() returns true if the action worked.
export function useSubmit() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(action) {
    setPending(true);
    setError('');
    try {
      await action();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setPending(false);
    }
  }

  return { pending, error, submit };
}
