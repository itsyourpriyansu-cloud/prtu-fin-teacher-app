import {useEffect, useState} from 'react';
import {flushSync} from 'react-dom';
import {AppShell, useAppShellMobile} from '@astryxdesign/core/AppShell';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Center} from '@astryxdesign/core/Center';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Divider} from '@astryxdesign/core/Divider';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {HStack, Layout, LayoutContent, LayoutFooter, StackItem, VStack} from '@astryxdesign/core/Layout';
import {Link} from '@astryxdesign/core/Link';
import {List, ListItem} from '@astryxdesign/core/List';
import {Popover} from '@astryxdesign/core/Popover';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {StatusDot} from '@astryxdesign/core/StatusDot';
import {Text} from '@astryxdesign/core/Text';
import {Token} from '@astryxdesign/core/Token';
import {TopNav, TopNavHeading, TopNavItem} from '@astryxdesign/core/TopNav';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {useTheme} from '@astryxdesign/core/theme';
import {useToast} from '@astryxdesign/core/Toast';
import {
  BanknotesIcon,
  BellAlertIcon,
  BellIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  HandThumbUpIcon,
  HomeIcon,
  InboxStackIcon,
  InformationCircleIcon,
  MoonIcon,
  SunIcon,
  UserCircleIcon,
  UserGroupIcon,
  WalletIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline';
import {
  BanknotesIcon as BanknotesSolid, HomeIcon as HomeSolid, InboxStackIcon as InboxSolid, UserCircleIcon as UserSolid, UserGroupIcon as GroupSolid,
} from '@heroicons/react/24/solid';
import {notificationsFor, ROLE_LABEL, tasksFor} from './domain';
import {
  derive,
  markAllNotificationsRead,
  markNotificationRead,
  resetDemo,
  setThemeMode,
  subscribeToasts,
  useStore,
} from './store';
import {ago, LogoMark, MemberAvatar, useMobileLayout} from './ui';
import {Login} from './screens/Login';
import {Home} from './screens/Home';
import {Cases, NewCase} from './screens/Cases';
import {CaseDetail} from './screens/CaseDetail';
import {Ledger} from './screens/Ledger';
import {MemberDetail, Members} from './screens/Members';
import {Me} from './screens/Me';
import type {DB, Member, NotificationItem} from './types';

const readPath = () => location.hash.slice(1) || '/';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const usePath = () => {
  const [path, setPath] = useState(readPath);
  useEffect(() => {
    const onHashChange = () => {
      const next = readPath();
      const doc = document as Document & {startViewTransition?: (cb: () => void) => void};
      if (doc.startViewTransition && !prefersReducedMotion()) {
        doc.startViewTransition(() => {
          flushSync(() => setPath(next));
        });
      } else {
        setPath(next);
      }
    };
    addEventListener('hashchange', onHashChange);
    return () => removeEventListener('hashchange', onHashChange);
  }, []);
  return path;
};

const NAV = [
  {key: 'home', href: '#/', label: 'Home', icon: HomeIcon, solid: HomeSolid},
  {key: 'cases', href: '#/cases', label: 'Cases', icon: InboxStackIcon, solid: InboxSolid},
  {key: 'ledger', href: '#/ledger', label: 'Ledger', icon: BanknotesIcon, solid: BanknotesSolid},
  {key: 'members', href: '#/members', label: 'Members', icon: UserGroupIcon, solid: GroupSolid},
  {key: 'me', href: '#/me', label: 'Me', icon: UserCircleIcon, solid: UserSolid},
];
const section = (path: string) => path.split('/')[1] || 'home';

export function App() {
  const {db, userId, error} = useStore();
  const path = usePath();
  const showToast = useToast();

  // Direct event subscription to the store's toast bus:
  // - Distinct notices stack cleanly (up to maxVisible=3) instead of overwriting each other.
  // - Error notices stay visible until manually dismissed (isAutoHide: false).
  useEffect(
    () =>
      subscribeToasts((notice) => {
        const toneIcon =
          notice.tone === 'error'
            ? XCircleIcon
            : notice.tone === 'warning'
              ? ExclamationTriangleIcon
              : notice.tone === 'info'
                ? InformationCircleIcon
                : CheckCircleIcon;
        const iconColor =
          notice.tone === 'success'
            ? 'success'
            : notice.tone === 'warning'
              ? 'warning'
              : 'inherit';

        let dismiss: (() => void) | undefined;
        const endContent = notice.action ? (
          <Button
            label={notice.action.label}
            variant="ghost"
            size="sm"
            href={notice.action.href}
            onClick={() => {
              notice.action?.onClick?.();
              dismiss?.();
            }}
          />
        ) : undefined;

        dismiss = showToast({
          type: notice.tone === 'error' ? 'error' : 'info',
          isAutoHide: notice.isAutoHide ?? notice.tone !== 'error',
          autoHideDuration: notice.autoHideDuration ?? (notice.action ? 6000 : 4500),
          uniqueID: notice.uniqueId,
          endContent,
          body: (
            <HStack gap={2} vAlign="center">
              <Icon icon={toneIcon} size="sm" color={iconColor} />
              <VStack gap={0}>
                {notice.title && (
                  <Text size="sm" weight="semibold" color="inherit">
                    {notice.title}
                  </Text>
                )}
                <Text size="sm" color="inherit" textWrap="pretty">
                  {notice.text}
                </Text>
              </VStack>
            </HStack>
          ),
        });
      }),
    [showToast],
  );

  useEffect(() => {
    window.scrollTo(0, 0);
    const main = document.querySelector<HTMLElement>('[role="main"], main');
    if (main) main.scrollTop = 0;
    const h = document.querySelector<HTMLElement>('[role="main"] h1, main h1');
    if (h) { h.tabIndex = -1; h.focus({preventScroll: true}); } // move focus to the new screen for screen readers
  }, [path, userId]);

  if (error || !db) {
    return (
      <Center height="100dvh" padding={5}>
        <EmptyState
          icon={<Icon icon={ExclamationTriangleIcon} size="lg" />}
          title="We couldn't open your data"
          description={error ?? undefined}
          headingLevel={1}
          actions={<Button label="Reset demo data" variant="primary" onClick={resetDemo} />}
        />
      </Center>
    );
  }
  const me = userId ? derive(db).byId.get(userId) : undefined;
  return me ? <Shell db={db} me={me} path={path} /> : <Login db={db} />;
}

function Shell({db, me, path}: {db: DB; me: Member; path: string}) {
  const {readNotifIds, notifPrefs} = useStore();
  const {isPhone, isVeryNarrow} = useMobileLayout();
  const {status} = derive(db);
  const st = status.get(me.id)!;
  const tasks = tasksFor(db, me, st);
  const caseTasks = tasks.filter((t) => t.href.startsWith('#/cases/')).length;
  const duesCount = st.dues.length;
  const notifications = notificationsFor(db, me, st, notifPrefs);

  const [, a, b] = path.split('/');
  const screen =
    a === 'cases' && b === 'new' ? <NewCase db={db} me={me} />
    : a === 'cases' && b ? <CaseDetail db={db} me={me} id={b} />
    : a === 'cases' ? <Cases db={db} me={me} />
    : a === 'ledger' ? <Ledger db={db} />
    : a === 'members' && b ? <MemberDetail db={db} me={me} id={b} />
    : a === 'members' ? <Members db={db} me={me} />
    : a === 'me' ? <Me db={db} me={me} />
    : <Home db={db} me={me} />;

  return (
    <AppShell
      height="fill"
      variant="surface"
      mobileNav={{hasToggle: false}}
      topNav={
        <TopNav
          heading={<TopNavHeading logo={<LogoMark size={30} />} heading="PRTU" subheading="Welfare" headingHref="#/" />}
          startContent={<DesktopNav path={path} caseTasks={caseTasks} />}
          endContent={
            <HStack gap={isPhone ? 1 : 1.5} vAlign="center">
              <ColorModeToggle />
              <NotificationBell items={notifications} readIds={readNotifIds} />
              <UserNavButton me={me} />
            </HStack>
          }
        />
      }>
      <Layout
        height="fill"
        contentWidth={720}
        content={<LayoutContent key={path} padding={isVeryNarrow ? 3 : isPhone ? 4 : 5}>{screen}</LayoutContent>}
        footer={<PhoneTabs path={path} caseTasks={caseTasks} duesCount={duesCount} />}
      />
    </AppShell>
  );
}

function ColorModeToggle() {
  const {mode} = useTheme();
  const isDark = mode === 'dark';
  return (
    <IconButton
      label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      tooltip={isDark ? 'Light mode' : 'Dark mode'}
      variant="ghost"
      size="md"
      icon={<Icon icon={isDark ? SunIcon : MoonIcon} />}
      onClick={() => setThemeMode(isDark ? 'light' : 'dark')}
    />
  );
}

type NotifTab = 'all' | 'action' | 'update';

function NotificationBell({items, readIds}: {items: NotificationItem[]; readIds: ReadonlySet<string>}) {
  const [isOpen, setIsOpen] = useState(false);
  const [tab, setTab] = useState<NotifTab>('all');
  const {isPhone, isCompact} = useMobileLayout();

  const unreadItems = items.filter((n) => !readIds.has(n.id));
  const unreadCount = unreadItems.length;
  const actionCount = items.filter((n) => n.kind === 'action').length;
  const updateCount = items.filter((n) => n.kind === 'update').length;

  const visible = items.filter((n) => {
    if (tab === 'action') return n.kind === 'action';
    if (tab === 'update') return n.kind === 'update';
    return true;
  });

  const handleOpenItem = (n: NotificationItem) => {
    markNotificationRead(n.id);
    setIsOpen(false);
  };

  const trigger =
    unreadCount > 0 ? (
      <Button
        label={`Notifications (${unreadCount} unread)`}
        variant="ghost"
        size="md"
        icon={<Icon icon={BellAlertIcon} />}
        tooltip={`${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`}
      >
        <Badge label={String(unreadCount)} variant="error" />
      </Button>
    ) : (
      <IconButton
        label="Notifications"
        variant="ghost"
        size="md"
        icon={<Icon icon={BellIcon} />}
        tooltip="Notifications"
      />
    );

  return (
    <Popover
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      presentation="adaptive"
      placement="below"
      alignment="end"
      width={isPhone ? undefined : 400}
      padding={0}
      label="Notifications"
      content={
        <VStack gap={0}>
          <VStack gap={3} paddingInline={4} paddingBlockStart={4} paddingBlockEnd={3}>
            <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
              <HStack gap={2} vAlign="center">
                <Heading level={3}>Notifications</Heading>
                {unreadCount > 0 && <Badge label={String(unreadCount)} variant="blue" />}
              </HStack>
              {unreadCount > 0 && (
                <Button
                  label="Mark all read"
                  variant="ghost"
                  size="sm"
                  onClick={() => markAllNotificationsRead(items.map((x) => x.id))}
                />
              )}
            </HStack>
            <SegmentedControl
              label="Filter notifications"
              value={tab}
              onChange={(v) => setTab(v as NotifTab)}
              layout="fill"
              size={isPhone ? 'md' : 'sm'}
            >
              <SegmentedControlItem value="all" label={isCompact ? `All (${items.length})` : `All (${items.length})`} />
              <SegmentedControlItem value="action" label={isCompact ? `Todo (${actionCount})` : `Action (${actionCount})`} />
              <SegmentedControlItem value="update" label={isCompact ? `News (${updateCount})` : `Updates (${updateCount})`} />
            </SegmentedControl>
          </VStack>

          <Divider />

          {visible.length > 0 ? (
            <VStack paddingInline={2} paddingBlock={2}>
              <List hasDividers>
                {visible.slice(0, 8).map((n) => {
                  const isUnread = !readIds.has(n.id);
                  const notifIcon =
                    n.category === 'polls' ? HandThumbUpIcon : n.category === 'dues' ? WalletIcon : DocumentTextIcon;
                  const tileVariant = !isUnread
                    ? 'muted'
                    : n.tone === 'success'
                      ? 'green'
                      : n.tone === 'warning'
                        ? 'yellow'
                        : n.tone === 'error'
                          ? 'red'
                          : 'blue';
                  const iconColor = !isUnread
                    ? 'secondary'
                    : n.tone === 'success'
                      ? 'success'
                      : n.tone === 'warning'
                        ? 'warning'
                        : n.tone === 'error'
                          ? 'error'
                          : 'accent';
                  return (
                    <ListItem
                      key={n.id}
                      label={
                        <HStack gap={1.5} vAlign="center" wrap="wrap">
                          <Text weight={isUnread ? 'semibold' : 'medium'} textWrap="pretty">
                            {n.title}
                          </Text>
                          {isUnread && n.kind === 'action' && <Token size="sm" color="blue" label="Action" />}
                        </HStack>
                      }
                      description={
                        <VStack gap={0.5}>
                          <Text type="supporting" color="secondary" textWrap="pretty">
                            {n.description}
                          </Text>
                          <Text type="supporting" color="secondary">
                            {ago(n.at)}
                          </Text>
                        </VStack>
                      }
                      startContent={
                        <Card variant={tileVariant} width={36} height={36} padding={0}>
                          <HStack width="100%" height="100%" hAlign="center" vAlign="center">
                            <Icon icon={notifIcon} size="sm" color={iconColor} />
                          </HStack>
                        </Card>
                      }
                      endContent={<Icon icon={ChevronRightIcon} size="sm" color="secondary" />}
                      href={n.href}
                      onClick={() => handleOpenItem(n)}
                    />
                  );
                })}
              </List>
            </VStack>
          ) : (
            <VStack padding={6}>
              <EmptyState
                isCompact
                icon={<Icon icon={CheckCircleIcon} size="md" color="success" />}
                title={tab === 'all' ? "You're all caught up" : 'Nothing in this tab'}
                description={
                  tab === 'action'
                    ? 'No pending tasks or dues need your attention.'
                    : tab === 'update'
                      ? 'Case and poll updates will appear here.'
                      : 'Open polls, dues reminders, and case updates appear here.'
                }
              />
            </VStack>
          )}

          <Divider />

          <HStack paddingInline={4} paddingBlock={3} hAlign="between" vAlign="center">
            <Text type="supporting" color="secondary">
              {visible.length > 8
                ? `Showing 8 of ${visible.length}`
                : unreadCount > 0
                  ? `${unreadCount} unread · ${items.length} total`
                  : `${items.length} total`}
            </Text>
            <Link href="#/me" color="accent" onClick={() => setIsOpen(false)}>
              <Text type="supporting" weight="medium" color="inherit">
                Notification settings
              </Text>
            </Link>
          </HStack>
        </VStack>
      }
    >
      {trigger}
    </Popover>
  );
}

function DesktopNav({path, caseTasks}: {path: string; caseTasks: number}) {
  const {isMobile} = useAppShellMobile();
  if (isMobile) return null;
  return NAV.map((n) => (
    <TopNavItem key={n.key} label={n.label} href={n.href} isSelected={section(path) === n.key}>
      {n.key === 'cases' && caseTasks > 0 ? (
        <HStack gap={1.5} vAlign="center">
          <Text color="inherit">{n.label}</Text>
          <StatusDot variant="accent" label="Pending tasks" />
        </HStack>
      ) : n.label}
    </TopNavItem>
  ));
}

function UserNavButton({me}: {me: Member}) {
  const {isMobile} = useAppShellMobile();
  if (isMobile) {
    return <MemberAvatar id={me.id} name={me.name} size="md" href="#/me" tooltip={`${me.name} · ${ROLE_LABEL[me.role]}`} />;
  }
  return (
    <HStack gap={2} vAlign="center">
      <VStack gap={0} hAlign="end">
        <Text size="sm" weight="medium">{me.name}</Text>
        <Text type="supporting" color="secondary">{ROLE_LABEL[me.role]}</Text>
      </VStack>
      <MemberAvatar id={me.id} name={me.name} size="md" href="#/me" tooltip={`${me.name} · ${ROLE_LABEL[me.role]}`} />
    </HStack>
  );
}

/** Floating sculpted pill dock on phones & compact screens — large tap targets, crisp icons + labels, active dark capsule, scroll-to-top on active re-tap. */
function PhoneTabs({path, caseTasks, duesCount}: {path: string; caseTasks: number; duesCount: number}) {
  const {isMobile} = useAppShellMobile();
  const isVeryNarrow = useMediaQuery('(max-width: 374px)', false);
  const {isLargeText} = useMobileLayout();
  if (!isMobile) return null;
  const activeKey = section(path);

  const scrollToTop = () => {
    const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth';
    window.scrollTo({top: 0, behavior});
    const main = document.querySelector<HTMLElement>('[role="main"], main');
    if (main) main.scrollTo({top: 0, behavior});
  };

  return (
    <LayoutFooter padding={0} label="Main">
      <VStack paddingInline={isVeryNarrow ? 1.5 : 3} paddingBlockStart={1} paddingBlockEnd={isVeryNarrow ? 2 : 3} hAlign="center">
        <Card variant="dock-shell" padding={isVeryNarrow ? 1 : 1.5} width="100%" maxWidth={440}>
          <Card variant="dock-track" padding={0.5}>
            <Grid columns={5} gap={0.5}>
              {NAV.map((n) => {
                const isSelected = activeKey === n.key;
                const isAtTabRoot = path === n.href.slice(1);
                const hasPending =
                  (n.key === 'cases' && caseTasks > 0) || (n.key === 'me' && duesCount > 0);
                return (
                  <ClickableCard
                    key={n.key}
                    variant={isSelected ? 'dock-tab-active' : 'dock-tab'}
                    padding={isVeryNarrow ? 0.5 : 1}
                    label={hasPending ? `${n.label} (action needed)` : n.label}
                    href={n.href}
                    aria-current={isSelected ? 'page' : undefined}
                    onClick={isAtTabRoot ? scrollToTop : undefined}
                  >
                    <VStack gap={0.5} hAlign="center" vAlign="center" height="100%">
                      <HStack gap={0.5} vAlign="start" hAlign="center">
                        <Icon
                          icon={isSelected ? n.solid : n.icon}
                          size={isVeryNarrow ? 'md' : 'lg'}
                          color="inherit"
                        />
                        {hasPending && (
                          <StatusDot
                            variant={n.key === 'me' ? 'warning' : 'accent'}
                            label={n.key === 'me' ? 'Dues pending' : 'Tasks pending'}
                          />
                        )}
                      </HStack>
                      <Text
                        size={isVeryNarrow || isLargeText ? 'xsm' : 'sm'}
                        color="inherit"
                        weight={isSelected ? 'semibold' : 'medium'}
                        textWrap="nowrap"
                      >
                        {n.label}
                      </Text>
                    </VStack>
                  </ClickableCard>
                );
              })}
            </Grid>
          </Card>
        </Card>
      </VStack>
    </LayoutFooter>
  );
}
