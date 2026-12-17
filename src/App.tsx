import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {flushSync} from 'react-dom';
import {AppShell, useAppShellMobile} from '@astryxdesign/core/AppShell';
import {Badge} from '@astryxdesign/core/Badge';
import {BottomSheet} from '@astryxdesign/core/BottomSheet';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Center} from '@astryxdesign/core/Center';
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
  AccountAlertTriangle,
  AccountInformationCircle,
  AccountNotification1,
  AccountNotification2,
  AccountNotificationCheck,
  AccountSettings,
  AccountUserCircle,
  AccountUsers2,
  BasicCancelContained,
  BasicCheckCircle,
  BasicHome,
  BasicLight,
  BasicMoon,
  CommunityFileText,
  CommunityFiles,
  CommunityThumbUp,
  CurrencyCoinRupee,
  FundReceiptLines,
  TradeChevronLeft,
  TradeChevronRight,
} from 'finicon';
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
import {
  ago,
  IconPlate,
  LogoMark,
  MemberAvatar,
  MobileNavBarContext,
  type MobileNavBarState,
  useMobileLayout,
  useReducedTransparency,
} from './ui';
import {Login} from './screens/Login';
import {Home} from './screens/Home';
import {Cases, NewCase} from './screens/Cases';
import {CaseDetail} from './screens/CaseDetail';
import {Ledger} from './screens/Ledger';
import {MemberDetail, Members} from './screens/Members';
import {Me} from './screens/Me';
import type {DB, Member, NotificationItem} from './types';

const readPath = () => location.hash.slice(1) || '/';
const pathDepth = (p: string) => p.split('/').filter(Boolean).length;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** S00 Router: tab-root switches are instant (no view transition, fixes F-15); drill-ins use a brief transition when motion is allowed. */
const usePath = () => {
  const [path, setPath] = useState(readPath);
  const prevRef = useRef(path);

  useEffect(() => {
    const onHashChange = () => {
      const next = readPath();
      const prev = prevRef.current;
      prevRef.current = next;
      const isDrillIn = pathDepth(next) > pathDepth(prev) && pathDepth(next) >= 2;
      const doc = document as Document & {startViewTransition?: (cb: () => void) => void};
      if (isDrillIn && doc.startViewTransition && !prefersReducedMotion()) {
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
  {key: 'home', href: '#/', label: 'Home', icon: BasicHome},
  {key: 'cases', href: '#/cases', label: 'Cases', icon: CommunityFiles},
  {key: 'ledger', href: '#/ledger', label: 'Ledger', icon: FundReceiptLines},
  {key: 'members', href: '#/members', label: 'Members', icon: AccountUsers2},
  {key: 'me', href: '#/me', label: 'Me', icon: AccountUserCircle},
];
const section = (path: string) => path.split('/')[1] || 'home';

export function App() {
  const {db, userId, error} = useStore();
  const path = usePath();
  const showToast = useToast();

  useEffect(
    () =>
      subscribeToasts((notice) => {
        const toneIcon =
          notice.tone === 'error'
            ? BasicCancelContained
            : notice.tone === 'warning'
              ? AccountAlertTriangle
              : notice.tone === 'info'
                ? AccountInformationCircle
                : BasicCheckCircle;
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
    document.querySelectorAll<HTMLElement>('[role="main"], main, .astryx-layout-content').forEach((el) => {
      el.scrollTop = 0;
    });
    const h = document.querySelector<HTMLElement>('[role="main"] h1, main h1');
    if (h) {
      h.tabIndex = -1;
      h.focus({preventScroll: true});
    }
  }, [path, userId]);

  if (error || !db) {
    return (
      <Center height="100dvh" padding={5}>
        <EmptyState
          icon={<Icon icon={AccountAlertTriangle} size="lg" />}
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
  const reducedTransparency = useReducedTransparency();
  const derived = useMemo(() => derive(db), [db]);
  const st = derived.status.get(me.id)!;
  const tasks = useMemo(() => tasksFor(db, me, st), [db, me, st]);
  const caseTasks = useMemo(() => tasks.filter((t) => t.href.startsWith('#/cases/')).length, [tasks]);
  const duesCount = st.dues.length;
  const notifications = useMemo(() => notificationsFor(db, me, st, notifPrefs), [db, me, st, notifPrefs]);

  const [navState, setNavState] = useState<MobileNavBarState>({});
  const [isScrolled, setIsScrolled] = useState(false);

  const patchNavState = useCallback((patch: Partial<MobileNavBarState>) => {
    setNavState((prev) => {
      let changed = false;
      for (const k of Object.keys(patch) as (keyof MobileNavBarState)[]) {
        if (prev[k] !== patch[k]) {
          changed = true;
          break;
        }
      }
      return changed ? {...prev, ...patch} : prev;
    });
  }, []);
  const resetNavState = useCallback(() => {
    setNavState({});
  }, []);
  const navCtxValue = useMemo(
    () => ({state: navState, setState: patchNavState, reset: resetNavState}),
    [navState, patchNavState, resetNavState],
  );

  // Reset scroll state on route change and track scroll > 8px for C01 glass header
  useEffect(() => {
    setIsScrolled(false);
    if (!isPhone) return;
    const onScroll = (ev: Event) => {
      const target = ev.target;
      const top =
        target instanceof HTMLElement
          ? target.scrollTop
          : window.scrollY || document.documentElement.scrollTop || 0;
      setIsScrolled(top > 8);
    };
    window.addEventListener('scroll', onScroll, {passive: true, capture: true});
    return () => window.removeEventListener('scroll', onScroll, {capture: true});
  }, [isPhone, path]);

  const [, a, b] = path.split('/');
  const isDrillIn = Boolean(b) || Boolean(navState.backHref || navState.onBack);
  const screen =
    a === 'cases' && b === 'new' ? <NewCase db={db} me={me} />
    : a === 'cases' && b ? <CaseDetail db={db} me={me} id={b} />
    : a === 'cases' ? <Cases db={db} me={me} />
    : a === 'ledger' ? <Ledger db={db} />
    : a === 'members' && b ? <MemberDetail db={db} me={me} id={b} />
    : a === 'members' ? <Members db={db} me={me} />
    : a === 'me' ? <Me db={db} me={me} />
    : <Home db={db} me={me} headerBell={<NotificationBell items={notifications} readIds={readNotifIds} />} />;

  const shellVariant = !isPhone
    ? 'surface'
    : isScrolled
      ? reducedTransparency
        ? 'surface-scrolled-solid'
        : 'surface-scrolled'
      : 'surface';

  const phoneTopNav = navState.hideBar ? undefined : (
    <HStack
      width="100%"
      minHeight={52}
      paddingInline={isVeryNarrow ? 3 : 4}
      paddingBlock={1}
      gap={2}
      vAlign="center"
      hAlign="between"
    >
      <HStack gap={1} vAlign="center" width={isDrillIn ? 44 : undefined}>
        {(navState.backHref || navState.onBack) && (
          <IconButton
            label={navState.backLabel ? `Back to ${navState.backLabel}` : 'Back'}
            variant="secondary"
            size="md"
            icon={<Icon icon={TradeChevronLeft} />}
            href={navState.onBack ? undefined : navState.backHref}
            onClick={navState.onBack}
          />
        )}
      </HStack>
      <StackItem size="fill">
        <HStack hAlign="center" vAlign="center">
          {(navState.isTitleCollapsed || isDrillIn) && navState.inlineTitle && (
            <Text weight="semibold" maxLines={1} aria-hidden="true">
              {navState.inlineTitle}
            </Text>
          )}
        </HStack>
      </StackItem>
      <HStack gap={1} vAlign="center" hAlign="end" width={isDrillIn && !navState.trailingAction ? 44 : undefined}>
        {navState.trailingAction}
        {!isDrillIn && (
          <>
            <NotificationBell items={notifications} readIds={readNotifIds} />
            <UserNavButton me={me} />
          </>
        )}
      </HStack>
    </HStack>
  );

  const desktopTopNav = (
    <TopNav
      heading={<TopNavHeading logo={<LogoMark size={30} />} heading="PRTU" subheading="Welfare" headingHref="#/" />}
      startContent={<DesktopNav path={path} caseTasks={caseTasks} />}
      endContent={
        <HStack gap={1.5} vAlign="center">
          <ColorModeToggle />
          <NotificationBell items={notifications} readIds={readNotifIds} />
          <UserNavButton me={me} />
        </HStack>
      }
    />
  );

  return (
    <MobileNavBarContext.Provider value={navCtxValue}>
      <AppShell
        height="fill"
        variant={shellVariant}
        mobileNav={{hasToggle: false}}
        topNav={isPhone ? phoneTopNav : desktopTopNav}
      >
        <Layout
          height="fill"
          contentWidth={720}
          content={
            <LayoutContent padding={isVeryNarrow ? 3 : isPhone ? 4 : 5}>
              <VStack paddingBlockEnd={isPhone ? 4 : 0}>{screen}</VStack>
            </LayoutContent>
          }
          footer={<PhoneTabs path={path} caseTasks={caseTasks} duesCount={duesCount} />}
        />
      </AppShell>
    </MobileNavBarContext.Provider>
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
      icon={<Icon icon={isDark ? BasicLight : BasicMoon} />}
      onClick={() => setThemeMode(isDark ? 'light' : 'dark')}
    />
  );
}

type NotifTab = 'all' | 'action' | 'update';

/** C33 / S13 Notifications: capped bottom sheet grouped into Needs you / Earlier on phones; Popover on desktop. */
export function NotificationBell({items, readIds}: {items: NotificationItem[]; readIds: ReadonlySet<string>}) {
  const [isOpen, setIsOpen] = useState(false);
  const [tab, setTab] = useState<NotifTab>('all');
  const {isPhone, isCompact, isVeryNarrow} = useMobileLayout();

  const unreadItems = items.filter((n) => !readIds.has(n.id));
  const unreadCount = unreadItems.length;
  const actionItems = items.filter((n) => n.kind === 'action');
  const earlierItems = items.filter((n) => n.kind !== 'action');
  const unreadActionCount = unreadItems.filter((n) => n.kind === 'action').length;
  const actionCount = actionItems.length;
  const updateCount = earlierItems.length;

  const visible = items.filter((n) => {
    if (tab === 'action') return n.kind === 'action';
    if (tab === 'update') return n.kind === 'update';
    return true;
  });

  const handleOpenItem = (n: NotificationItem) => {
    markNotificationRead(n.id);
    setIsOpen(false);
  };

  if (isPhone) {
    const pad = isVeryNarrow ? 3 : 4;
    const renderRow = (n: NotificationItem, isActionGroup: boolean) => {
      const isUnread = !readIds.has(n.id);
      const notifIcon =
        n.category === 'polls' ? CommunityThumbUp : n.category === 'dues' ? CurrencyCoinRupee : CommunityFileText;
      return (
        <ListItem
          key={n.id}
          align="start"
          startContent={
            <HStack gap={1.5} vAlign="center">
              {isUnread && <StatusDot variant="accent" label="Unread" />}
              <IconPlate icon={notifIcon} tone={isActionGroup ? 'warning' : 'neutral'} shape="circle" size={40} />
            </HStack>
          }
          label={
            <Text size="sm" weight={isUnread ? 'semibold' : 'normal'} textWrap="pretty">
              {n.title}
            </Text>
          }
          description={
            <VStack gap={0.5}>
              <Text size="xsm" color="secondary" textWrap="pretty">{n.description}</Text>
              <Text size="xsm" color="secondary">{ago(n.at)}</Text>
            </VStack>
          }
          endContent={<Icon icon={TradeChevronRight} size="sm" color="secondary" />}
          href={n.href}
          onClick={() => handleOpenItem(n)}
        />
      );
    };

    return (
      <>
        {unreadActionCount > 0 ? (
          <Button
            label={`Notifications (${unreadActionCount} action item${unreadActionCount === 1 ? '' : 's'})`}
            variant="ghost"
            size="md"
            icon={<Icon icon={AccountNotification2} />}
            onClick={() => setIsOpen(true)}
          >
            <Badge label={String(unreadActionCount)} variant="orange" />
          </Button>
        ) : (
          <HStack gap={0} vAlign="start">
            <IconButton
              label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
              variant="ghost"
              size="md"
              icon={<Icon icon={unreadCount > 0 ? AccountNotification2 : AccountNotification1} />}
              onClick={() => setIsOpen(true)}
            />
            {unreadCount > 0 && <StatusDot variant="accent" label="Unread notifications" />}
          </HStack>
        )}

        <BottomSheet
          isOpen={isOpen}
          onOpenChange={setIsOpen}
          label="Notifications"
          purpose="info"
          height="capped"
          padding={0}
        >
          <Layout
            height="auto"
            header={
              <HStack gap={2} vAlign="center" hAlign="between" paddingInline={pad} paddingBlock={3}>
                <Heading level={2}>Notifications</Heading>
                {unreadCount > 0 && (
                  <Button
                    label="Mark all read"
                    variant="section-link"
                    size="md"
                    onClick={() => markAllNotificationsRead(items.map((x) => x.id))}
                  />
                )}
              </HStack>
            }
            content={
              <LayoutContent padding={pad}>
                {items.length > 0 ? (
                  <VStack gap={5}>
                    {actionItems.length > 0 && (
                      <VStack gap={2}>
                        <HStack gap={2} vAlign="center">
                          <Heading level={3}>Needs you</Heading>
                          <Badge label={String(actionItems.length)} variant="orange" />
                        </HStack>
                        <Card variant="group" padding={0}>
                          <List hasDividers>{actionItems.map((n) => renderRow(n, true))}</List>
                        </Card>
                      </VStack>
                    )}
                    {earlierItems.length > 0 && (
                      <VStack gap={2}>
                        <Heading level={3}>Earlier</Heading>
                        <Card variant="group" padding={0}>
                          <List hasDividers>{earlierItems.map((n) => renderRow(n, false))}</List>
                        </Card>
                      </VStack>
                    )}
                  </VStack>
                ) : (
                  <VStack paddingBlock={6}>
                    <EmptyState
                      isCompact
                      icon={<Icon icon={AccountNotificationCheck} size="lg" color="secondary" />}
                      title="You're all caught up"
                    />
                  </VStack>
                )}
              </LayoutContent>
            }
            footer={
              <LayoutFooter hasDivider padding={pad}>
                <HStack hAlign="center" vAlign="center" width="100%">
                  <Button
                    label="Notification settings"
                    variant="section-link"
                    size="md"
                    icon={<Icon icon={AccountSettings} size="sm" />}
                    href="#/me"
                    onClick={() => setIsOpen(false)}
                  />
                </HStack>
              </LayoutFooter>
            }
          />
        </BottomSheet>
      </>
    );
  }

  const trigger =
    unreadCount > 0 ? (
      <Button
        label={`Notifications (${unreadCount} unread)`}
        variant="ghost"
        size="md"
        icon={<Icon icon={AccountNotification2} />}
        tooltip={`${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`}
      >
        <Badge label={String(unreadCount)} variant="error" />
      </Button>
    ) : (
      <IconButton
        label="Notifications"
        variant="ghost"
        size="md"
        icon={<Icon icon={AccountNotification1} />}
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
      width={400}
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
              size="sm"
            >
              <SegmentedControlItem value="all" label={`All (${items.length})`} />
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
                    n.category === 'polls' ? CommunityThumbUp : n.category === 'dues' ? CurrencyCoinRupee : CommunityFileText;
                  const tileVariant = !isUnread
                    ? 'muted'
                    : n.tone === 'success'
                      ? 'green'
                      : n.tone === 'warning'
                        ? 'orange'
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
                      endContent={<Icon icon={TradeChevronRight} size="sm" color="secondary" />}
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
                icon={<Icon icon={BasicCheckCircle} size="md" color="success" />}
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
    // C01: 44x44 target wrapping a 32px avatar (fixes F-11)
    return (
      <Button
        label={`${me.name} · ${ROLE_LABEL[me.role]} · Open profile`}
        variant="ghost"
        size="md"
        href="#/me"
      >
        <MemberAvatar id={me.id} name={me.name} size={32} tooltip={false} />
      </Button>
    );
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

/** C02 Floating glass capsule tab bar: semantic links, raised pill selection, labels always visible, instant tab switch. */
function PhoneTabs({path, caseTasks, duesCount}: {path: string; caseTasks: number; duesCount: number}) {
  const {isMobile} = useAppShellMobile();
  const isVeryNarrow = useMediaQuery('(max-width: 359px)', false);
  const reducedTransparency = useReducedTransparency();
  if (!isMobile) return null;
  const activeKey = section(path);

  const scrollToTop = () => {
    const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth';
    window.scrollTo({top: 0, behavior});
    document.querySelectorAll<HTMLElement>('[role="main"], main, .astryx-layout-content').forEach((el) => {
      el.scrollTo({top: 0, behavior});
    });
  };

  return (
    <LayoutFooter padding={0} role="navigation" label="Main">
      <VStack paddingInline={isVeryNarrow ? 2 : 3} paddingBlockStart={1} paddingBlockEnd={2} hAlign="center">
        <Card
          variant={reducedTransparency ? 'dock-shell-solid' : 'dock-shell'}
          padding={1}
          width="100%"
          maxWidth={420}
        >
          <Grid columns={5} gap={0.5} width="100%">
            {NAV.map((n) => {
              const isSelected = activeKey === n.key;
              const isAtTabRoot = path === n.href.slice(1);
              const hasCasesDot = n.key === 'cases' && caseTasks > 0;
              const hasDuesDot = n.key === 'me' && duesCount > 0;
              const hasPending = hasCasesDot || hasDuesDot;
              const accessibleLabel = hasCasesDot
                ? `${n.label}, ${caseTasks} action${caseTasks === 1 ? '' : 's'} waiting`
                : hasDuesDot
                  ? `${n.label}, ${duesCount} month${duesCount === 1 ? '' : 's'} due`
                  : n.label;
              return (
                <Button
                  key={n.key}
                  href={n.href}
                  width="100%"
                  variant={isSelected ? 'dock-tab-active' : 'dock-tab'}
                  label={accessibleLabel}
                  aria-current={isSelected ? 'page' : undefined}
                  onClick={isAtTabRoot ? scrollToTop : undefined}
                >
                  <VStack gap={0.5} hAlign="center" vAlign="center">
                    <HStack gap={0} vAlign="start" hAlign="center">
                      <Icon
                        icon={n.icon}
                        size={isVeryNarrow ? 'md' : 'lg'}
                        color="inherit"
                      />
                      {hasPending && (
                        <StatusDot
                          variant="warning"
                          label={hasDuesDot ? 'Dues due' : 'Action needed'}
                        />
                      )}
                    </HStack>
                    <Text
                      size={isVeryNarrow ? '3xs' : '2xs'}
                      color="inherit"
                      weight={isSelected ? 'semibold' : 'medium'}
                      textWrap="nowrap"
                    >
                      {n.label}
                    </Text>
                  </VStack>
                </Button>
              );
            })}
          </Grid>
        </Card>
      </VStack>
    </LayoutFooter>
  );
}
