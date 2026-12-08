import { Body1, Button, Card, Title1 } from '@fluentui/react-components';
import { AddRegular, ArrowRightRegular, ShieldCheckmarkRegular } from '@fluentui/react-icons';
import { useNavigate } from 'react-router-dom';

interface RecoveryHeroProps {
  deviceCount: number;
  onViewDevices: () => void;
}

export function RecoveryHero({ deviceCount, onViewDevices }: RecoveryHeroProps) {
  const navigate = useNavigate();
  return (
    <Card className="recovery-hero">
      <svg className="hero-mesh" aria-hidden="true" viewBox="0 0 800 400" preserveAspectRatio="none">
        <defs>
          <radialGradient id="hero-a" cx="0%" cy="0%" r="80%">
            <stop offset="0%" stopColor="var(--brand-accent)" stopOpacity="0.55" />
            <stop offset="100%" stopColor="var(--brand-accent)" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="hero-b" cx="100%" cy="100%" r="80%">
            <stop offset="0%" stopColor="var(--brand-primary)" stopOpacity="0.55" />
            <stop offset="100%" stopColor="var(--brand-primary)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="800" height="400" fill="url(#hero-a)" />
        <rect width="800" height="400" fill="url(#hero-b)" />
      </svg>
      <div className="hero-content">
        <div className="hero-copy">
          <p className="hero-eyebrow"><ShieldCheckmarkRegular aria-hidden="true" /> OWNER-CONTROLLED RECOVERY</p>
          <Title1 as="h2" className="hero-title">Your devices. One clear way back.</Title1>
          <Body1 className="hero-description">
            Keep recovery references in one private workspace. Every recovery step stays in your hands.
          </Body1>
          <div className="hero-actions">
            <Button appearance="primary" icon={<AddRegular />} onClick={() => navigate('/devices/new')}>
              Add a device
            </Button>
            <Button appearance="subtle" icon={<ArrowRightRegular />} onClick={onViewDevices}>
              View enrolled devices
            </Button>
          </div>
        </div>
        <div className="hero-summary" aria-label="Enrolled device count">
          <span className="hero-summary__label">ENROLLED DEVICES</span>
          <strong>{String(deviceCount).padStart(2, '0')}</strong>
          <span>Owner-confirmed records</span>
        </div>
      </div>
    </Card>
  );
}
