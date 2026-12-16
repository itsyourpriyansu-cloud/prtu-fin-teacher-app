import {useState, type FormEvent} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Center} from '@astryxdesign/core/Center';
import {Divider} from '@astryxdesign/core/Divider';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Layout';
import {List, ListItem} from '@astryxdesign/core/List';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Token} from '@astryxdesign/core/Token';
import {useTheme} from '@astryxdesign/core/theme';
import {
  ArrowLeftIcon,
  ChevronRightIcon,
  DevicePhoneMobileIcon,
  KeyIcon,
  MoonIcon,
  SunIcon,
} from '@heroicons/react/24/outline';
import {DEMO_OTP, formatPhone, normalizePhone} from '../demoConfig';
import {getSettings, inr} from '../domain';
import {derive, setThemeMode, signIn, toast} from '../store';
import {LogoMark, MemberAvatar, PhotoBanner, PHOTOS, RoleToken, useMobileLayout} from '../ui';
import {ActiveTag} from './Members';
import type {DB, Member, Role} from '../types';

const ROLE_HINT: Record<Role, string> = {
  admin: 'Poll results, fund settings, add members & roles',
  president: 'Approve polls, sanction & close polls',
  secretary: 'Approve polls, co-sanction & review',
  treasurer: 'Disburse funds & collect dues',
  committee: 'Review failed polls & capture handover',
  member: 'Vote on polls & raise welfare cases',
};

type AccountFilter = 'all' | 'officials' | 'members';

export function Login({db}: {db: DB}) {
  const {status} = derive(db);
  const cfg = getSettings(db);
  const {mode} = useTheme();
  const isDark = mode === 'dark';
  const {isPhone, isVeryNarrow} = useMobileLayout();
  const [group, setGroup] = useState<AccountFilter>('all');

  // Phone + Demo OTP login state
  const [phoneInput, setPhoneInput] = useState('');
  const [phoneErr, setPhoneErr] = useState<string | undefined>();
  const [pendingMember, setPendingMember] = useState<Member | null>(null);
  const [otp, setOtp] = useState('');
  const [otpErr, setOtpErr] = useState<string | undefined>();

  const demoAccounts = db.members.slice(0, 8).filter((m) => {
    if (group === 'officials') return m.role !== 'member';
    if (group === 'members') return m.role === 'member';
    return true;
  });

  const completeSignIn = (member: Member) => {
    signIn(member.id);
    toast({
      text: `Signed in as ${member.name} (${formatPhone(member.phone)})`,
      tone: 'success',
      uniqueId: 'signin-ok',
    });
  };

  const handleRequestOtp = (e: FormEvent) => {
    e.preventDefault();
    const digits = normalizePhone(phoneInput);
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setPhoneErr('Enter a valid 10-digit Indian mobile number (e.g. 9848000001).');
      return;
    }
    const matched = db.members.find((m) => normalizePhone(m.phone) === digits);
    if (!matched) {
      setPhoneErr('Number not found in PRTU register. Try 9848000001 – 9848000008 or pick a demo teacher below.');
      return;
    }
    setPhoneErr(undefined);
    setPendingMember(matched);
    setOtp('');
    setOtpErr(undefined);
    toast({
      title: 'Demo OTP ready',
      text: `Use code ${DEMO_OTP} to sign in as ${matched.name}`,
      tone: 'info',
      uniqueId: 'demo-otp',
    });
  };

  const handleVerifyOtp = (e: FormEvent) => {
    e.preventDefault();
    if (!pendingMember) return;
    if (otp.trim() !== DEMO_OTP) {
      setOtpErr(`Invalid code. Enter the demo OTP ${DEMO_OTP}.`);
      return;
    }
    setOtpErr(undefined);
    completeSignIn(pendingMember);
  };

  const fillDemoPhone = (member: Member) => {
    setPhoneInput(member.phone);
    setPhoneErr(undefined);
    setPendingMember(member);
    setOtp(DEMO_OTP);
    setOtpErr(undefined);
  };

  return (
    <Center axis="horizontal" padding={isVeryNarrow ? 3 : isPhone ? 4 : 5} minHeight="100dvh">
      <VStack gap={isPhone ? 5 : 6} maxWidth={480} width="100%">
        <HStack gap={2} vAlign="center" hAlign="between">
          <HStack gap={2} vAlign="center">
            <LogoMark size={28} />
            <Text weight="semibold">PRTU Welfare</Text>
          </HStack>
          <IconButton
            label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            tooltip={isDark ? 'Light mode' : 'Dark mode'}
            variant="ghost"
            size="md"
            icon={<Icon icon={isDark ? SunIcon : MoonIcon} />}
            onClick={() => setThemeMode(isDark ? 'light' : 'dark')}
          />
        </HStack>

        <PhotoBanner
          id={PHOTOS.hero}
          ratio={isPhone ? (isVeryNarrow ? 4 / 3 : 16 / 10) : 16 / 10}
          alt="Government school teacher standing beside a classroom chalkboard"
          isPriority
        >
          <VStack gap={isPhone ? 2 : 3}>
            <LogoMark size={isPhone ? 36 : 44} tone="inverse" />
            <VStack gap={1}>
              <Heading level={1} type={isPhone ? 'display-3' : 'display-2'} color="inherit" textWrap="balance">PRTU Welfare</Heading>
              <Text color="inherit" textWrap="pretty">
                Teachers standing by teachers. {inr(cfg.fee)} a month, decided together on an open ledger.
              </Text>
            </VStack>
          </VStack>
        </PhotoBanner>

        {/* Primary Phone Number + Demo OTP Sign-In */}
        <Card padding={isPhone ? 4 : 5} elevation="low">
          {!pendingMember ? (
            <form onSubmit={handleRequestOtp} noValidate>
              <VStack gap={4}>
                <VStack gap={1}>
                  <HStack gap={2} vAlign="center">
                    <Icon icon={DevicePhoneMobileIcon} size="sm" color="accent" />
                    <Heading level={2}>Sign in with mobile number</Heading>
                  </HStack>
                  <Text type="supporting" color="secondary" textWrap="pretty">
                    Enter your 10-digit registered mobile number to receive a 6-digit login code.
                  </Text>
                </VStack>

                <TextInput
                  label="Registered mobile number (+91)"
                  type="tel"
                  inputMode="numeric"
                  placeholder="98480 00001"
                  value={phoneInput}
                  onChange={(val) => {
                    setPhoneInput(val.replace(/[^\d+\s-]/g, '').slice(0, 15));
                    if (phoneErr) setPhoneErr(undefined);
                  }}
                  status={phoneErr ? {type: 'error', message: phoneErr} : undefined}
                  hasClear
                  isRequired
                />

                <Button
                  label="Send demo OTP"
                  variant="primary"
                  size="lg"
                  width="full"
                  type="submit"
                />
              </VStack>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} noValidate>
              <VStack gap={4}>
                <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
                  <Button
                    label="Change number"
                    variant="ghost"
                    size="sm"
                    icon={<Icon icon={ArrowLeftIcon} size="xsm" />}
                    onClick={() => {
                      setPendingMember(null);
                      setOtp('');
                      setOtpErr(undefined);
                    }}
                  />
                  <Token size="sm" color="green" label={`Demo OTP: ${DEMO_OTP}`} />
                </HStack>

                <Card variant="muted" padding={3}>
                  <HStack gap={3} vAlign="center">
                    <MemberAvatar id={pendingMember.id} name={pendingMember.name} size="md" tooltip={false} />
                    <StackItem size="fill">
                      <VStack gap={0.5}>
                        <HStack gap={2} vAlign="center" wrap="wrap">
                          <Text weight="semibold">{pendingMember.name}</Text>
                          <RoleToken role={pendingMember.role} />
                        </HStack>
                        <Text type="supporting" color="secondary" hasTabularNumbers>
                          {formatPhone(pendingMember.phone)} · {pendingMember.district}
                        </Text>
                      </VStack>
                    </StackItem>
                  </HStack>
                </Card>

                <TextInput
                  label="6-digit verification code"
                  type="text"
                  inputMode="numeric"
                  placeholder={DEMO_OTP}
                  value={otp}
                  onChange={(val) => {
                    setOtp(val.replace(/\D/g, '').slice(0, 6));
                    if (otpErr) setOtpErr(undefined);
                  }}
                  description={`Demo environment: enter ${DEMO_OTP} to verify and continue.`}
                  status={otpErr ? {type: 'error', message: otpErr} : undefined}
                  isRequired
                />

                {isPhone ? (
                  <VStack gap={2} hAlign="stretch">
                    <Button
                      label="Verify & sign in"
                      variant="primary"
                      size="lg"
                      width="full"
                      type="submit"
                    />
                    <Button
                      label={`Fill demo code (${DEMO_OTP})`}
                      variant="secondary"
                      size="lg"
                      width="full"
                      icon={<Icon icon={KeyIcon} size="sm" />}
                      onClick={() => {
                        setOtp(DEMO_OTP);
                        setOtpErr(undefined);
                      }}
                    />
                  </VStack>
                ) : (
                  <HStack gap={2}>
                    <Button
                      label={`Fill ${DEMO_OTP}`}
                      variant="secondary"
                      size="lg"
                      icon={<Icon icon={KeyIcon} size="sm" />}
                      onClick={() => {
                        setOtp(DEMO_OTP);
                        setOtpErr(undefined);
                      }}
                    />
                    <StackItem size="fill">
                      <Button
                        label="Verify & sign in"
                        variant="primary"
                        size="lg"
                        width="full"
                        type="submit"
                      />
                    </StackItem>
                  </HStack>
                )}
              </VStack>
            </form>
          )}
        </Card>

        <Divider />

        {/* One-Tap Demo Accounts Directory */}
        <VStack gap={3}>
          <VStack gap={0.5}>
            <Heading level={2} textWrap="balance">Quick demo accounts</Heading>
            {isPhone && (
              <Text type="supporting" color="secondary" textWrap="pretty">
                Tap any teacher below to sign in right away.
              </Text>
            )}
          </VStack>

          {isPhone ? (
            <SegmentedControl
              label="Filter demo accounts"
              value={group}
              onChange={(v) => setGroup(v as AccountFilter)}
              layout="fill"
            >
              <SegmentedControlItem value="all" label="All" />
              <SegmentedControlItem value="officials" label="Officials" />
              <SegmentedControlItem value="members" label="Teachers" />
            </SegmentedControl>
          ) : (
            <HStack gap={2} wrap="wrap">
              <Token size="sm" label="All roles" color={group === 'all' ? 'blue' : 'default'} onClick={() => setGroup('all')} />
              <Token size="sm" label="Office bearers" color={group === 'officials' ? 'purple' : 'default'} onClick={() => setGroup('officials')} />
              <Token size="sm" label="Teachers" color={group === 'members' ? 'teal' : 'default'} onClick={() => setGroup('members')} />
            </HStack>
          )}

          <Card padding={0} elevation="low">
            <List hasDividers density="spacious">
              {demoAccounts.map((m) => {
                const st = status.get(m.id)!;
                const hint = st.active ? ROLE_HINT[m.role] : `${st.streak} of ${cfg.activeAfter} mo · preview non-active view`;
                return (
                  <ListItem
                    key={m.id}
                    align={isPhone ? 'start' : 'center'}
                    label={
                      <HStack gap={2} vAlign="center" wrap="wrap">
                        <Text weight="semibold">{m.name}</Text>
                        <RoleToken role={m.role} />
                      </HStack>
                    }
                    description={
                      <VStack gap={1}>
                        <Text type="supporting" color="primary" hasTabularNumbers>
                          {formatPhone(m.phone)} · {m.district}
                        </Text>
                        <Text type="supporting" color="secondary" textWrap="pretty">
                          {hint}
                        </Text>
                        {isPhone && (
                          <HStack gap={2} vAlign="center" wrap="wrap">
                            <ActiveTag isActive={st.active} />
                            <Button
                              label="Use OTP"
                              variant="secondary"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                fillDemoPhone(m);
                              }}
                            />
                          </HStack>
                        )}
                      </VStack>
                    }
                    startContent={<MemberAvatar id={m.id} name={m.name} size="md" tooltip={false} />}
                    endContent={
                      isPhone ? (
                        <Icon icon={ChevronRightIcon} size="sm" color="secondary" />
                      ) : (
                        <HStack gap={2} vAlign="center">
                          <Button
                            label="OTP"
                            variant="secondary"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              fillDemoPhone(m);
                            }}
                          />
                          <ActiveTag isActive={st.active} />
                          <Icon icon={ChevronRightIcon} size="sm" color="secondary" />
                        </HStack>
                      )
                    }
                    onClick={() => completeSignIn(m)}
                  />
                );
              })}
            </List>
          </Card>
        </VStack>

        <Text type="supporting" color="secondary" justify="center">
          PRTU Teachers&apos; Welfare Portal · Open ledger &amp; democratic member polls
        </Text>
      </VStack>
    </Center>
  );
}
