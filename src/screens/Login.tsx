import {useEffect, useState, type FormEvent} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Center} from '@astryxdesign/core/Center';
import {Collapsible} from '@astryxdesign/core/Collapsible';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {HStack, VStack} from '@astryxdesign/core/Layout';
import {List, ListItem} from '@astryxdesign/core/List';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {TradeChevronLeft, TradeChevronRight} from 'finicon';
import {DEMO_OTP, formatPhone, normalizePhone} from '../demoConfig';
import {ROLE_LABEL} from '../domain';
import {signIn, toast} from '../store';
import {LogoMark, MemberAvatar, PhotoBanner, PHOTOS, useMobileLayout} from '../ui';
import type {DB, Member} from '../types';

function formatLivePhone(digits: string) {
  const clean = digits.replace(/\D/g, '').slice(0, 10);
  if (clean.length <= 5) return clean;
  return `${clean.slice(0, 5)} ${clean.slice(5)}`;
}

export function Login({db}: {db: DB}) {
  const {isPhone, isVeryNarrow} = useMobileLayout();
  const [phoneInput, setPhoneInput] = useState('');
  const [phoneErr, setPhoneErr] = useState<string | undefined>();
  const [pendingMember, setPendingMember] = useState<Member | null>(null);
  const [otp, setOtp] = useState('');
  const [otpErr, setOtpErr] = useState<string | undefined>();
  const [resendSec, setResendSec] = useState(30);

  const demoAccounts = db.members.slice(0, 8);

  useEffect(() => {
    if (!pendingMember || resendSec <= 0) return;
    const id = window.setInterval(() => {
      setResendSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [pendingMember, resendSec]);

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
      setPhoneErr('Enter a 10-digit mobile number starting with 6–9.');
      return;
    }
    const matched = db.members.find((m) => normalizePhone(m.phone) === digits);
    if (!matched) {
      setPhoneErr('Number not found in PRTU register. Try 98480 00001 – 98480 00008 or pick a demo account below.');
      return;
    }
    setPhoneErr(undefined);
    setPendingMember(matched);
    setOtp('');
    setOtpErr(undefined);
    setResendSec(30);
    toast({
      title: 'Verification code sent',
      text: `Demo OTP is ${DEMO_OTP} for ${matched.name}`,
      tone: 'info',
      uniqueId: 'demo-otp',
    });
  };

  const verifyCode = (code: string, member: Member) => {
    if (code.trim() !== DEMO_OTP) {
      setOtpErr("That code didn't match. Check the SMS and try again.");
      return;
    }
    setOtpErr(undefined);
    completeSignIn(member);
  };

  const handleVerifyOtp = (e: FormEvent) => {
    e.preventDefault();
    if (!pendingMember) return;
    verifyCode(otp, pendingMember);
  };

  // S01: One control per demo row — fills number and opens OTP step with code prefilled (fixes F-04)
  const openDemoOtp = (member: Member) => {
    setPhoneInput(formatLivePhone(member.phone));
    setPhoneErr(undefined);
    setPendingMember(member);
    setOtp(DEMO_OTP);
    setOtpErr(undefined);
    setResendSec(30);
  };

  const handleOtpChange = (val: string) => {
    const cleaned = val.replace(/\D/g, '').slice(0, 6);
    setOtp(cleaned);
    if (otpErr) setOtpErr(undefined);
    if (cleaned.length === 6 && pendingMember) {
      verifyCode(cleaned, pendingMember);
    }
  };

  if (pendingMember) {
    return (
      <Center axis="horizontal" padding={isVeryNarrow ? 3 : isPhone ? 4 : 5} minHeight="100dvh">
        <VStack gap={5} maxWidth={440} width="100%">
          <HStack hAlign="start">
            <IconButton
              label="Change number"
              tooltip="Change number"
              variant="secondary"
              size="md"
              icon={<Icon icon={TradeChevronLeft} />}
              onClick={() => {
                setPendingMember(null);
                setOtp('');
                setOtpErr(undefined);
              }}
            />
          </HStack>

          <VStack gap={1}>
            <Heading level={1} textWrap="balance">Enter the code</Heading>
            <Text color="secondary" hasTabularNumbers>
              Sent to {formatPhone(pendingMember.phone)}
            </Text>
          </VStack>

          <form onSubmit={handleVerifyOtp} noValidate>
            <VStack gap={4}>
              {/* C26 OTP field: numeric keypad + SMS one-time-code autofill (fixes F-05) */}
              <TextInput
                label="6-digit code"
                isLabelHidden
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                enterKeyHint="done"
                hasAutoFocus
                hasAutoCorrect={false}
                hasSpellCheck={false}
                size="lg"
                placeholder="123456"
                value={otp}
                onChange={handleOtpChange}
                status={otpErr ? {type: 'error', message: otpErr} : undefined}
                isRequired
              />

              <HStack hAlign="start" vAlign="center">
                {resendSec > 0 ? (
                  <Text size="xsm" color="secondary" hasTabularNumbers>
                    Resend code in 0:{String(resendSec).padStart(2, '0')}
                  </Text>
                ) : (
                  <Button
                    label="Resend code"
                    variant="section-link"
                    size="md"
                    onClick={() => {
                      setResendSec(30);
                      toast({text: `Demo OTP is ${DEMO_OTP}`, tone: 'info', uniqueId: 'demo-otp'});
                    }}
                  />
                )}
              </HStack>

              <VStack gap={2} hAlign="stretch">
                <Button
                  label="Verify & sign in"
                  variant="primary"
                  size="lg"
                  width="full"
                  type="submit"
                />
                <Button
                  label={`Use demo code ${DEMO_OTP}`}
                  variant="ghost"
                  size="md"
                  width="full"
                  onClick={() => {
                    setOtp(DEMO_OTP);
                    setOtpErr(undefined);
                  }}
                />
              </VStack>
            </VStack>
          </form>
        </VStack>
      </Center>
    );
  }

  return (
    <Center axis="horizontal" padding={isVeryNarrow ? 3 : isPhone ? 4 : 5} minHeight="100dvh">
      <VStack gap={5} maxWidth={440} width="100%">
        {/* S01: 16:9 hero photo with NO text overlay */}
        <PhotoBanner
          id={PHOTOS.hero}
          ratio={16 / 9}
          alt="Government school teacher standing beside a classroom chalkboard"
          isPriority
        />

        {/* Single PRTU Welfare lockup (fixes F-03) */}
        <VStack gap={1.5}>
          <HStack gap={2} vAlign="center">
            <LogoMark size={32} />
            <Heading level={1} type="display-3">PRTU Welfare</Heading>
          </HStack>
          <Text color="secondary" textWrap="pretty">
            Teachers standing by teachers.
          </Text>
        </VStack>

        {/* Primary phone form (fixes F-30) */}
        <form onSubmit={handleRequestOtp} noValidate>
          <VStack gap={4}>
            <TextInput
              label="Mobile number"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              enterKeyHint="go"
              size="lg"
              startIcon={<Text size="sm" weight="semibold" color="secondary">+91</Text>}
              placeholder="98480 00001"
              value={phoneInput}
              onChange={(val) => {
                setPhoneInput(formatLivePhone(val));
                if (phoneErr) setPhoneErr(undefined);
              }}
              description="We'll send a 6-digit code by SMS."
              status={phoneErr ? {type: 'error', message: phoneErr} : undefined}
              hasClear
              isRequired
            />

            <Button
              label="Get OTP"
              variant="primary"
              size="lg"
              width="full"
              type="submit"
            />
          </VStack>
        </form>

        {/* S01: Collapsed demo accounts group, ONE control per row (fixes Critical F-04) */}
        <VStack gap={2}>
          <Card variant="group" padding={4}>
            <Collapsible
              defaultIsOpen={false}
              trigger={<Text weight="semibold">Demo: try an account</Text>}
            >
              <VStack paddingBlockStart={3}>
                <List hasDividers>
                  {demoAccounts.map((m) => (
                    <ListItem
                      key={m.id}
                      align="center"
                      startContent={<MemberAvatar id={m.id} name={m.name} size={40} tooltip={false} />}
                      label={<Text weight="semibold">{m.name}</Text>}
                      description={
                        <Text type="supporting" color="secondary">
                          {ROLE_LABEL[m.role]} · {m.district}
                        </Text>
                      }
                      endContent={<Icon icon={TradeChevronRight} size="sm" color="secondary" />}
                      onClick={() => openDemoOtp(m)}
                    />
                  ))}
                </List>
              </VStack>
            </Collapsible>
          </Card>

          <Text size="xsm" color="secondary" justify="center">
            Demo OTP is {DEMO_OTP}. No real SMS is sent.
          </Text>
        </VStack>
      </VStack>
    </Center>
  );
}
