import {
  Avatar,
  Badge,
  Body1,
  Button,
  Card,
  CardHeader,
  Divider,
  Subtitle1,
  Tab,
  TabList,
  Text,
  Toolbar,
  Tooltip,
} from '@fluentui/react-components';
import {
  ArrowExitRegular,
  ClockRegular,
  HomeRegular,
  PersonRegular,
  SettingsRegular,
  ShieldCheckmarkRegular,
  WeatherMoonRegular,
  WeatherSunnyRegular,
  LaptopRegular,
} from '@fluentui/react-icons';
import { motion, useReducedMotion } from 'motion/react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useThemeMode } from '../app/theme';
import { DevStateSwitcher } from './DevStateSwitcher';

const navigation = [
  { route: '/', label: 'Overview', icon: <HomeRegular /> },
  { route: '/devices/new', label: 'Devices', icon: <LaptopRegular /> },
  { route: '/history', label: 'History', icon: <ClockRegular /> },
  { route: '/account', label: 'Account & consent', icon: <PersonRegular /> },
];

export function AppShell() {
  const { user, logout } = useAuth();
  const { resolvedTheme, cycleTheme } = useThemeMode();
  const location = useLocation();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const selectedRoute = location.pathname.startsWith('/devices/')
    ? '/devices/new'
    : navigation.find((item) => item.route === location.pathname)?.route ?? '/';

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="portal-shell">
      <header className="portal-header">
        <Toolbar className="header-toolbar" aria-label="Beacon Recovery workspace">
          <Link className="brand-link" to="/" aria-label="Beacon Recovery overview">
            <span className="brand-mark"><ShieldCheckmarkRegular aria-hidden="true" /></span>
            <span className="brand-name"><Subtitle1>Beacon <strong>Recovery</strong></Subtitle1></span>
          </Link>
          <div className="header-actions">
            <Badge appearance="tint" color="success" icon={<ShieldCheckmarkRegular />}>
              Owner workspace
            </Badge>
            <Tooltip content={`Theme: ${resolvedTheme}. Switch theme.`} relationship="label">
              <Button
                appearance="subtle"
                icon={resolvedTheme === 'dark' ? <WeatherSunnyRegular /> : <WeatherMoonRegular />}
                onClick={cycleTheme}
                aria-label={`Switch theme from ${resolvedTheme}`}
              />
            </Tooltip>
            <Avatar name={user?.displayName ?? 'Owner'} color="brand" size={32} />
            <Text className="header-owner">{user?.displayName ?? 'Owner'}</Text>
            <Button appearance="subtle" icon={<ArrowExitRegular />} onClick={() => void handleLogout()}>
              Sign out
            </Button>
          </div>
        </Toolbar>
      </header>

      <div className="portal-nav-wrap">
        <TabList
          className="portal-nav"
          selectedValue={selectedRoute}
          onTabSelect={(_, data) => {
            if (typeof data.value === 'string') navigate(data.value);
          }}
          aria-label="Primary navigation"
        >
          {navigation.map((item) => (
            <Tab key={item.route} value={item.route} icon={item.icon}>
              {item.label}
            </Tab>
          ))}
        </TabList>
      </div>

      <div className="portal-body">
        <aside className="portal-sidebar" aria-label="Recovery workspace details">
          <div className="sidebar-kicker">YOUR WORKSPACE</div>
          <Card className="sidebar-card">
            <CardHeader
              image={<span className="sidebar-icon"><ShieldCheckmarkRegular aria-hidden="true" /></span>}
              header={<Text weight="semibold">Privacy by design</Text>}
              description={<Body1>Recovery stays owner-authorized.</Body1>}
            />
            <Divider />
            <ul className="privacy-list">
              <li><ShieldCheckmarkRegular aria-hidden="true" /><span>No provider passwords collected</span></li>
              <li><ShieldCheckmarkRegular aria-hidden="true" /><span>No location requests</span></li>
              <li><ShieldCheckmarkRegular aria-hidden="true" /><span>Official recovery handoffs only</span></li>
            </ul>
          </Card>
          <Card className="support-card" appearance="filled-alternative">
            <SettingsRegular aria-hidden="true" />
            <Text weight="semibold">Need to update consent?</Text>
            <Body1>Review notifications and privacy preferences at any time.</Body1>
            <Button appearance="subtle" onClick={() => navigate('/account')}>Review preferences</Button>
          </Card>
          <div className="sidebar-note">
            <span className="sidebar-note__dot" />
            Local preview · Data stays in this browser
          </div>
        </aside>

        <motion.main
          key={location.pathname}
          className="portal-main"
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
          transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.4, 0, 0.2, 1] }}
        >
          <Outlet />
        </motion.main>
      </div>

      <footer className="portal-footer">
        <span>Beacon Recovery · Private to your owner account</span>
        <span>Provider credentials are never requested or stored</span>
      </footer>
      <DevStateSwitcher />
    </div>
  );
}
