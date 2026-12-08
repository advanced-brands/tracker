import {
  Body1,
  Button,
  Card,
  MessageBar,
  MessageBarBody,
  Switch,
  Title2,
} from '@fluentui/react-components';
import {
  CheckmarkCircleRegular,
  LockClosedRegular,
  PersonRegular,
  SaveRegular,
  ShieldCheckmarkRegular,
} from '@fluentui/react-icons';
import { useState } from 'react';
import { api } from '../api';
import { DataState } from '../components/DataState';
import { PageHeading } from '../components/PageHeading';
import { useApiResource } from '../hooks/useApiResource';
import { useAuth } from '../hooks/useAuth';
import type { ConsentSettings } from '../types/domain';

function consentInput(settings: ConsentSettings) {
  return {
    recoveryNotifications: settings.recoveryNotifications,
    securityAlerts: settings.securityAlerts,
    usageImprovement: settings.usageImprovement,
  };
}

export function AccountPage() {
  const { user } = useAuth();
  const { data: settings, loading, error, reload, setData } = useApiResource(() => api.getConsent());
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const empty = !settings;

  async function savePreferences(nextSettings: ConsentSettings) {
    setSaving(true);
    setSaveError(null);
    setSaved(false);
    try {
      const updated = await api.updateConsent(consentInput(nextSettings));
      setData(updated);
      setSaved(true);
    } catch (requestError) {
      setSaveError(requestError instanceof Error ? requestError.message : 'Unable to save these preferences.');
    } finally {
      setSaving(false);
    }
  }

  async function createRecommendedPreferences() {
    setSaving(true);
    setSaveError(null);
    try {
      const recommended = await api.updateConsent({
        recoveryNotifications: true,
        securityAlerts: true,
        usageImprovement: false,
      });
      setData(recommended);
      setSaved(true);
    } catch (requestError) {
      setSaveError(requestError instanceof Error ? requestError.message : 'Unable to save these preferences.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="OWNER ACCOUNT SETTINGS"
        title="Account & consent"
        description="Review your portal sign-in and choose how privacy preferences are applied."
      />
      {saveError ? <MessageBar intent="error"><MessageBarBody>{saveError}</MessageBarBody></MessageBar> : null}
      <DataState
        loading={loading}
        error={error}
        empty={empty}
        onRetry={() => void reload()}
        emptyTitle="Set your privacy preferences"
        emptyDescription="Choose the notifications you want. Provider credentials and location are never requested by this portal."
        emptyAction={<Button appearance="primary" disabled={saving} onClick={() => void createRecommendedPreferences()}>Use recommended privacy settings</Button>}
      >
        {settings ? (
          <>
            <Card className="account-identity-card">
              <div className="identity-avatar"><PersonRegular aria-hidden="true" /></div>
              <div className="identity-copy">
                <p className="eyebrow">SIGNED IN TO BEACON RECOVERY</p>
                <Title2>{user?.displayName ?? 'Owner account'}</Title2>
                <Body1>{user?.email ?? 'Local owner account'}</Body1>
              </div>
              <div className="identity-status"><CheckmarkCircleRegular aria-hidden="true" /> Authenticated</div>
              <div className="identity-note">Portal account only · Not connected to a platform provider</div>
            </Card>

            {saved ? <MessageBar intent="success"><MessageBarBody>Privacy preferences saved for this recovery portal.</MessageBarBody></MessageBar> : null}
            <div className="settings-grid">
              <Card className="settings-card">
                <div className="settings-heading">
                  <div className="metric-card__icon metric-card__icon--blue"><PersonRegular aria-hidden="true" /></div>
                  <div><Title2>Recovery notifications</Title2><Body1>Choose the portal alerts you receive.</Body1></div>
                </div>
                <label className="setting-row">
                  <span><strong>Recovery notifications</strong><Body1>Receive important owner recovery status updates.</Body1></span>
                  <Switch
                    checked={settings.recoveryNotifications}
                    onChange={(_, data) => setData({ ...settings, recoveryNotifications: data.checked })}
                    aria-label="Enable recovery notifications"
                  />
                </label>
                <label className="setting-row">
                  <span><strong>Security alerts</strong><Body1>Receive essential alerts about this portal account.</Body1></span>
                  <Switch
                    checked={settings.securityAlerts}
                    onChange={(_, data) => setData({ ...settings, securityAlerts: data.checked })}
                    aria-label="Enable security alerts"
                  />
                </label>
                <label className="setting-row">
                  <span><strong>Optional usage improvement</strong><Body1>Share limited diagnostics to improve this portal experience.</Body1></span>
                  <Switch
                    checked={settings.usageImprovement}
                    onChange={(_, data) => setData({ ...settings, usageImprovement: data.checked })}
                    aria-label="Allow optional usage improvement"
                  />
                </label>
              </Card>

              <div className="settings-stack">
                <Card className="privacy-setting-card">
                  <div className="settings-heading">
                    <div className="metric-card__icon metric-card__icon--green"><LockClosedRegular aria-hidden="true" /></div>
                    <div><Title2>Credential collection</Title2><Body1>Provider secrets are never collected.</Body1></div>
                  </div>
                  <div className="locked-setting"><span><strong>Passwords, recovery keys, and codes</strong><Body1>This portal does not ask for or store provider credentials.</Body1></span><span className="locked-pill">Never</span></div>
                </Card>
                <Card className="privacy-setting-card">
                  <div className="settings-heading">
                    <div className="metric-card__icon metric-card__icon--teal"><ShieldCheckmarkRegular aria-hidden="true" /></div>
                    <div><Title2>Location privacy</Title2><Body1>Location access is not part of this recovery workflow.</Body1></div>
                  </div>
                  <div className="locked-setting"><span><strong>Precise or approximate location</strong><Body1>No browser location permission is requested.</Body1></span><span className="locked-pill">Not requested</span></div>
                </Card>
                <Card className="privacy-setting-card">
                  <div className="settings-heading">
                    <div className="metric-card__icon metric-card__icon--amber"><CheckmarkCircleRegular aria-hidden="true" /></div>
                    <div><Title2>Consent choices</Title2><Body1>Optional settings remain in your control.</Body1></div>
                  </div>
                  <div className="consent-summary">
                    <span><CheckmarkCircleRegular aria-hidden="true" /> Essential security alerts {settings.securityAlerts ? 'enabled' : 'disabled'}</span>
                    <span><CheckmarkCircleRegular aria-hidden="true" /> Optional diagnostics {settings.usageImprovement ? 'approved' : 'not approved'}</span>
                  </div>
                </Card>
              </div>
            </div>

            <div className="form-actions settings-actions">
              <span className="muted-copy">Preferences updated {new Date(settings.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
              <Button
                appearance="primary"
                icon={<SaveRegular />}
                disabled={saving}
                onClick={() => void savePreferences(settings)}
              >
                {saving ? 'Saving preferences…' : 'Save privacy preferences'}
              </Button>
            </div>
          </>
        ) : null}
      </DataState>
    </div>
  );
}
