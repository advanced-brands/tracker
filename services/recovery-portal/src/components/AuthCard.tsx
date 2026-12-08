import { Body1, Card, CardHeader, Subtitle1 } from '@fluentui/react-components';
import { ShieldCheckmarkRegular } from '@fluentui/react-icons';
import type { ReactNode } from 'react';

interface AuthCardProps {
  title: string;
  description: string;
  children: ReactNode;
}

export function AuthCard({ title, description, children }: AuthCardProps) {
  return (
    <main className="auth-page">
      <section className="auth-brand" aria-label="Beacon Recovery">
        <span className="brand-mark"><ShieldCheckmarkRegular aria-hidden="true" /></span>
        <Subtitle1>Beacon <strong>Recovery</strong></Subtitle1>
      </section>
      <Card className="auth-card">
        <CardHeader header={<Subtitle1 as="h1">{title}</Subtitle1>} description={<Body1>{description}</Body1>} />
        {children}
      </Card>
      <p className="auth-privacy-note">
        Your account is for this recovery portal only. Never enter an Apple, Google, or Microsoft password here.
      </p>
    </main>
  );
}
