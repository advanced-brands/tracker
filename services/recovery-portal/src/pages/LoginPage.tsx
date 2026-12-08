import {
  Body1,
  Button,
  Field,
  Input,
  MessageBar,
  MessageBarBody,
} from '@fluentui/react-components';
import { ArrowRightRegular, LockClosedRegular } from '@fluentui/react-icons';
import { FormEvent, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AuthCard } from '../components/AuthCard';
import { useAuth } from '../hooks/useAuth';

export function LoginPage() {
  const { user, status, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (status === 'loading') {
    return <main className="auth-page"><div className="auth-loading">Loading your secure workspace…</div></main>;
  }
  if (user) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!email.includes('@') || password.length < 6) {
      setError('Enter a valid portal email and a password of at least 6 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await login({ email, password });
      navigate('/', { replace: true });
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthCard title="Welcome back" description="Sign in to your owner recovery workspace.">
      <form className="auth-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
        {error ? <MessageBar intent="error"><MessageBarBody>{error}</MessageBarBody></MessageBar> : null}
        <Field label="Portal email" required>
          <Input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(_, data) => setEmail(data.value)}
            placeholder="you@example.com"
          />
        </Field>
        <Field label="Portal password" required>
          <Input
            type="password"
            autoComplete="current-password"
            contentBefore={<LockClosedRegular />}
            value={password}
            onChange={(_, data) => setPassword(data.value)}
            placeholder="At least 6 characters"
          />
        </Field>
        <Body1 className="muted-copy">This is not a provider sign-in. Your platform account password is never requested.</Body1>
        <Button type="submit" appearance="primary" icon={<ArrowRightRegular />} iconPosition="after" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in to recovery portal'}
        </Button>
        <div className="auth-divider"><span>New to Beacon Recovery?</span></div>
        <Button appearance="secondary" className="auth-secondary-action" onClick={() => navigate('/create-account')}>
          Create account
        </Button>
      </form>
    </AuthCard>
  );
}
