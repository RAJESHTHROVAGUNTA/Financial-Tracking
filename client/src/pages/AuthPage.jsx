import { useState } from 'react';
import { Link } from 'react-router';
import Alert from '../components/Alert.jsx';
import Field from '../components/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthPage({ mode }) {
  const auth = useAuth();
  const isRegister = mode === 'register';
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const bind = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event) => setValues({ ...values, [name]: event.target.value }),
  });

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError('');
    try {
      const { name, ...credentials } = values;
      await (isRegister ? auth.register(values) : auth.login(credentials));
    } catch (error) {
      setErrors(error.fields ?? {});
      setFormError(error.message);
      setBusy(false);
    }
  }

  return (
    <main className="auth">
      <span className="brand">FinTrack</span>
      <h1>{isRegister ? 'Create your account' : 'Log in'}</h1>
      <p className="muted">Track what you earn, what you spend and what is left.</p>
      <form onSubmit={handleSubmit} noValidate>
        {isRegister && <Field label="Name" autoComplete="name" {...bind('name')} />}
        <Field label="Email" type="email" autoComplete="email" {...bind('email')} />
        <Field
          label={isRegister ? 'Password (at least 8 characters)' : 'Password'}
          type="password"
          autoComplete={isRegister ? 'new-password' : 'current-password'}
          {...bind('password')}
        />
        {formError && <Alert message={formError} />}
        <button type="submit" className="button primary" disabled={busy}>
          {isRegister ? 'Create account' : 'Log in'}
        </button>
      </form>
      <p>
        {isRegister ? 'Already have an account? ' : 'New to FinTrack? '}
        <Link to={isRegister ? '/login' : '/register'}>
          {isRegister ? 'Log in' : 'Create an account'}
        </Link>
      </p>
    </main>
  );
}
