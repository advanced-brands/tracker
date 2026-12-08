import {
  Button,
  Field,
  Input,
  MessageBar,
  MessageBarBody,
} from '@fluentui/react-components';
import { PersonAddRegular } from '@fluentui/react-icons';
import { FormEvent, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AuthCard } from '../components/AuthCard';
import { useAuth } from '../hooks/useAuth';

export function CreateAccountPage() {
  const { user, status, createAccount } = useAuth();
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (status === 'loading') {
    return <main className="auth-page"><div className="auth-loading">Preparing your account…</div></main>;
  }
  if (user) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (displayName.trim().length < 2) {
      setError('Enter your name to create your recovery portal account.');
      return;
    }
    if (!email.includes('@') || password.length < 8) {
      setError('Use a valid email address and a password with at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await createAccount({ displayName, email, password });
      navigate('/', { replace: true });
    } catch (registrationError) {
      setError(registrationError instanceof Error ? registrationError.message : 'Unable to create your account.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthCard title="Create your account" description="Set up a private owner account for your recovery workspace.">
      <form className="auth-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
        {error ? <MessageBar intent="error"><MessageBarBody>{error}</MessageBarBody></MessageBar> : null}
        <Field
          label="Your name"
          required
          validationState={displayName.length > 0 && displayName.trim().length < 2 ? 'error' : 'none'}
          validationMessage={displayName.length > 0 && displayName.trim().length < 2 ? 'Enter at least 2 characters.' : undefined}
        >
          <Input value={displayName} onChange={(_, data) => setDisplayName(data.value)} autoComplete="name" />
        </Field>
        <Field
          label="Portal email"
          required
          validationState={email.length > 0 && !email.includes('@') ? 'error' : 'none'}
          validationMessage={email.length > 0 && !email.includes('@') ? 'Enter a valid email address.' : undefined}
        >
          <Input type="email" value={email} onChange={(_, data) => setEmail(data.value)} autoComplete="email" />
        </Field>
        <Field
          label="Create a portal password"
          required
          validationState={password.length > 0 && password.length < 8 ? 'warning' : 'none'}
          validationMessage={password.length > 0 && password.length < 8 ? 'Use at least 8 characters.' : 'For this portal account only; not a provider password.'}
        >
          <Input type="password" value={password} onChange={(_, data) => setPassword(data.value)} autoComplete="new-password" />
        </Field>
        <Button type="submit" appearance="primary" icon={<PersonAddRegular />} disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create recovery portal account'}
        </Button>
        <div className="auth-divider"><span>Already have an account?</span></div>
        <Button appearance="secondary" className="auth-secondary-action" onClick={() => navigate('/login')}>
          Sign in
        </Button>
      </form>
    </AuthCard>
  );
}
