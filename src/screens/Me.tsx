import {useEffect, useState} from 'react';
import {AlertDialog} from '@astryxdesign/core/AlertDialog';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Collapsible} from '@astryxdesign/core/Collapsible';
import {Divider} from '@astryxdesign/core/Divider';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Layout';
import {List, ListItem} from '@astryxdesign/core/List';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {StatusDot} from '@astryxdesign/core/StatusDot';
import {Switch} from '@astryxdesign/core/Switch';
import {Text} from '@astryxdesign/core/Text';
import {Token} from '@astryxdesign/core/Token';
import {ArrowPathIcon, ArrowRightStartOnRectangleIcon, ChevronRightIcon, Cog6ToothIcon, ComputerDesktopIcon, MoonIcon, SunIcon, WalletIcon} from '@heroicons/react/24/outline';
import {DEMO_OTP, formatPhone} from '../demoConfig';
import {DEFAULT_SETTINGS, getSettings, inr, monthLabel} from '../domain';
import {act, derive, resetDemo, setTextScale, setThemeMode, signIn, signOut, toast, updateNotificationPrefs, useStore} from '../store';
import {ActionSheet, MemberAvatar, RoleToken, useMobileLayout} from '../ui';
import {CaseRows, MembershipCard, PaySheet, ProfileHeader} from './Members';
import type {DB, FundSettings, Member, TextScale, ThemeMode} from '../types';

export function Me({db, me}: {db: DB; me: Member}) {
  const {notifPrefs, themeMode, textScale} = useStore();
  const {isPhone} = useMobileLayout();
  const st = derive(db).status.get(me.id)!;
  const cfg = getSettings(db);
  const [paying, setPaying] = useState(false);
  const [editingSettings, setEditingSettings] = useState(false);
  const [resetting, setResetting] = useState(false);
  const cases = db.cases.filter((c) => c.memberId === me.id);
  const paidTotal = db.ledger.filter((e) => e.type === 'subscription' && e.memberId === me.id).reduce((s, e) => s + e.amount, 0);

  return (
    <VStack gap={isPhone ? 5 : 6}>
      <ProfileHeader
        m={me}
        phone={formatPhone(me.phone)}
        contributed={inr(paidTotal)}
        joinedLabel={monthLabel(me.joined)}
      />

      <Card variant={st.dues.length > 0 ? 'yellow' : 'green'} padding={isPhone ? 4 : 5} elevation="low">
        {isPhone ? (
          <VStack gap={3} hAlign="stretch">
            <VStack gap={0.5}>
              <Text type="supporting" color="secondary">Subscription due</Text>
              <Text type="display-3" weight="semibold" hasTabularNumbers>{inr(st.dues.length * cfg.fee)}</Text>
              <Text type="supporting" color="secondary" textWrap="pretty">
                {st.dues.length
                  ? `${st.dues.length} month${st.dues.length > 1 ? 's' : ''} · ${inr(cfg.fee)}/month`
                  : 'All paid up. Thank you for standing with fellow teachers!'}
              </Text>
            </VStack>
            {st.dues.length > 0 ? (
              <Button label="Pay now" variant="primary" size="lg" width="full" icon={<Icon icon={WalletIcon} />} onClick={() => setPaying(true)} />
            ) : (
              <HStack gap={1.5} vAlign="center">
                <StatusDot variant="success" label="Up to date" />
                <Text weight="semibold">Up to date</Text>
              </HStack>
            )}
          </VStack>
        ) : (
          <HStack gap={4} vAlign="center" wrap="wrap">
            <StackItem size="fill">
              <VStack gap={0.5}>
                <Text type="supporting" color="secondary">Subscription due</Text>
                <Text type="display-3" weight="semibold" hasTabularNumbers>{inr(st.dues.length * cfg.fee)}</Text>
                <Text type="supporting" color="secondary">
                  {st.dues.length
                    ? `${st.dues.length} month${st.dues.length > 1 ? 's' : ''} · ${inr(cfg.fee)}/month`
                    : 'All paid up. Thank you for standing with fellow teachers!'}
                </Text>
              </VStack>
            </StackItem>
            {st.dues.length > 0 ? (
              <Button label="Pay now" variant="primary" size="lg" icon={<Icon icon={WalletIcon} />} onClick={() => setPaying(true)} />
            ) : (
              <HStack gap={1.5} vAlign="center">
                <StatusDot variant="success" label="Up to date" />
                <Text weight="semibold">Up to date</Text>
              </HStack>
            )}
          </HStack>
        )}
      </Card>

      <MembershipCard
        st={st}
        joined={me.joined}
        activeAfter={cfg.activeAfter}
        fee={cfg.fee}
        onPay={st.dues.length > 0 ? () => setPaying(true) : undefined}
      />

      <VStack gap={3}>
        <Heading level={2}>My cases</Heading>
        {cases.length ? (
          <CaseRows cases={cases} />
        ) : (
          <Card padding={5}>
            <EmptyState isCompact title="You haven't raised any case" description="Active members can submit a welfare support request anytime." actions={<Button label="Raise a case" variant="secondary" href="#/cases/new" />} />
          </Card>
        )}
      </VStack>

      <VStack gap={3}>
        <VStack gap={0.5}>
          <Heading level={2}>{isPhone ? 'Display & readability' : 'Appearance'}</Heading>
          <Text type="supporting" color="secondary" textWrap="pretty">
            {isPhone
              ? 'Adjust brightness and text size for comfortable reading'
              : 'Switch between bright daylight and dark indigo surfaces'}
          </Text>
        </VStack>
        <Card padding={isPhone ? 4 : 5} elevation="low">
          <VStack gap={4}>
            <VStack gap={2}>
              {isPhone && <Text weight="medium">Color theme</Text>}
              <SegmentedControl
                label="Color mode"
                value={themeMode}
                onChange={(m) => setThemeMode(m as ThemeMode)}
                layout="fill"
              >
                <SegmentedControlItem value="light" label="Light" icon={<Icon icon={SunIcon} />} />
                <SegmentedControlItem value="dark" label="Dark" icon={<Icon icon={MoonIcon} />} />
                <SegmentedControlItem value="system" label="System" icon={<Icon icon={ComputerDesktopIcon} />} />
              </SegmentedControl>
            </VStack>
            {isPhone && (
              <>
                <Divider />
                <VStack gap={2}>
                  <VStack gap={0.5}>
                    <Text weight="medium">Text size</Text>
                    <Text type="supporting" color="secondary" textWrap="pretty">
                      Make headings, rupee amounts, and buttons larger on mobile.
                    </Text>
                  </VStack>
                  <SegmentedControl
                    label="Mobile text size"
                    value={textScale}
                    onChange={(v) => setTextScale(v as TextScale)}
                    layout="fill"
                  >
                    <SegmentedControlItem value="standard" label="Standard" />
                    <SegmentedControlItem value="large" label="Large" />
                    <SegmentedControlItem value="xlarge" label="Extra" />
                  </SegmentedControl>
                </VStack>
              </>
            )}
          </VStack>
        </Card>
      </VStack>

      <VStack gap={3}>
        <VStack gap={0.5}>
          <Heading level={2}>Notifications</Heading>
          <Text type="supporting" color="secondary">Choose which alerts appear in your notification bell and confirmation toasts</Text>
        </VStack>
        <Card padding={isPhone ? 4 : 5}>
          <VStack gap={4}>
            <Switch
              label="Open poll alerts"
              description="Notify you when active welfare polls need your vote"
              value={notifPrefs.polls}
              onChange={(v) => updateNotificationPrefs({polls: v})}
              labelPosition="start"
              labelSpacing="spread"
              width="100%"
            />
            <Divider />
            <Switch
              label="Subscription dues reminders"
              description="Show a reminder when monthly dues are unpaid"
              value={notifPrefs.dues}
              onChange={(v) => updateNotificationPrefs({dues: v})}
              labelPosition="start"
              labelSpacing="spread"
              width="100%"
            />
            <Divider />
            <Switch
              label="Case & officer updates"
              description="Track approvals, evidence requests, disbursements, and case outcomes"
              value={notifPrefs.cases}
              onChange={(v) => updateNotificationPrefs({cases: v})}
              labelPosition="start"
              labelSpacing="spread"
              width="100%"
            />
            <Divider />
            <Switch
              label="Action confirmation toasts"
              description="Show brief confirmation toasts after actions (error alerts always stay on)"
              value={notifPrefs.toasts}
              onChange={(v) => updateNotificationPrefs({toasts: v})}
              labelPosition="start"
              labelSpacing="spread"
              width="100%"
            />
          </VStack>
        </Card>
      </VStack>

      {me.role === 'admin' && (
        <VStack gap={3}>
          <HStack gap={2} vAlign="center">
            <StackItem size="fill">
              <VStack gap={0.5}>
                <Heading level={2}>Fund settings</Heading>
                <Text type="supporting" color="secondary">Admin controls for subscription, eligibility, case caps, and voting</Text>
              </VStack>
            </StackItem>
            <Button label="Edit" variant="secondary" icon={<Icon icon={Cog6ToothIcon} />} onClick={() => setEditingSettings(true)} />
          </HStack>
          <Card padding={isPhone ? 4 : 5}>
            <MetadataList label={{position: isPhone ? 'top' : 'start'}}>
              <MetadataListItem label="Monthly subscription">{inr(cfg.fee)} / month</MetadataListItem>
              <MetadataListItem label="Active membership streak">{cfg.activeAfter} continuous month{cfg.activeAfter === 1 ? '' : 's'}</MetadataListItem>
              <MetadataListItem label="Case amount range">{inr(cfg.caseMin)} – {inr(cfg.caseCap)}</MetadataListItem>
              <MetadataListItem label="Poll voting window">{cfg.pollDays} day{cfg.pollDays === 1 ? '' : 's'}</MetadataListItem>
            </MetadataList>
          </Card>
        </VStack>
      )}

      <Divider />

      <VStack gap={3}>
        {isPhone ? (
          <Card padding={4} elevation="low">
            <Collapsible
              defaultIsOpen={false}
              trigger={
                <VStack gap={0.5}>
                  <HStack gap={2} vAlign="center" wrap="wrap">
                    <Heading level={2}>Demo account switcher</Heading>
                    <Token size="sm" color="green" label={`OTP ${DEMO_OTP}`} />
                  </HStack>
                  <Text type="supporting" color="secondary" textWrap="pretty">
                    Switch between 8 teacher and office-bearer roles
                  </Text>
                </VStack>
              }
            >
              <VStack paddingBlockStart={3}>
                <Card padding={0} variant="muted">
                  <List hasDividers density="spacious">
                    {db.members.slice(0, 8).map((m) => {
                      const isCurrent = m.id === me.id;
                      return (
                        <ListItem
                          key={m.id}
                          align="start"
                          startContent={<MemberAvatar id={m.id} name={m.name} size="sm" tooltip={false} />}
                          label={
                            <HStack gap={2} vAlign="center" wrap="wrap">
                              <Text weight={isCurrent ? 'semibold' : 'medium'}>{m.name}</Text>
                              <RoleToken role={m.role} />
                            </HStack>
                          }
                          description={
                            <Text type="supporting" color="secondary" hasTabularNumbers>
                              {formatPhone(m.phone)} · {m.district}
                            </Text>
                          }
                          endContent={
                            isCurrent ? (
                              <Token size="sm" color="blue" label="Current" />
                            ) : (
                              <Icon icon={ChevronRightIcon} size="sm" color="secondary" />
                            )
                          }
                          onClick={
                            isCurrent
                              ? undefined
                              : () => {
                                  signIn(m.id);
                                  toast({text: `Switched to ${m.name} (${formatPhone(m.phone)})`, tone: 'info', uniqueId: 'switch-demo'});
                                }
                          }
                        />
                      );
                    })}
                  </List>
                </Card>
              </VStack>
            </Collapsible>
          </Card>
        ) : (
          <>
            <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
              <VStack gap={0.5}>
                <Heading level={2}>Account &amp; demo switcher</Heading>
                <Text type="supporting" color="secondary">Tap any role to switch accounts during a demo, or sign out to test Phone + OTP login</Text>
              </VStack>
              <Token size="sm" color="green" label={`Demo OTP: ${DEMO_OTP}`} />
            </HStack>

            <Card padding={0} elevation="low">
              <List hasDividers>
                {db.members.slice(0, 8).map((m) => {
                  const isCurrent = m.id === me.id;
                  return (
                    <ListItem
                      key={m.id}
                      startContent={<MemberAvatar id={m.id} name={m.name} size="sm" tooltip={false} />}
                      label={
                        <HStack gap={2} vAlign="center" wrap="wrap">
                          <Text weight={isCurrent ? 'semibold' : 'medium'}>{m.name}</Text>
                          <RoleToken role={m.role} />
                        </HStack>
                      }
                      description={
                        <Text type="supporting" color="secondary" hasTabularNumbers>
                          {formatPhone(m.phone)} · {m.district}
                        </Text>
                      }
                      endContent={
                        isCurrent ? (
                          <Token size="sm" color="blue" label="Current" />
                        ) : (
                          <Icon icon={ChevronRightIcon} size="sm" color="secondary" />
                        )
                      }
                      onClick={
                        isCurrent
                          ? undefined
                          : () => {
                              signIn(m.id);
                              toast({text: `Switched to ${m.name} (${formatPhone(m.phone)})`, tone: 'info', uniqueId: 'switch-demo'});
                            }
                      }
                    />
                  );
                })}
              </List>
            </Card>
          </>
        )}

        <VStack gap={2} hAlign="stretch">
          <Button label="Sign out (Phone + OTP screen)" variant="secondary" size={isPhone ? 'lg' : 'md'} width={isPhone ? 'full' : undefined} icon={<Icon icon={ArrowRightStartOnRectangleIcon} />} onClick={signOut} />
          <Button label="Reset demo data" variant="ghost" size={isPhone ? 'lg' : 'md'} width={isPhone ? 'full' : undefined} icon={<Icon icon={ArrowPathIcon} />} onClick={() => setResetting(true)} />
        </VStack>
      </VStack>

      <PaySheet isOpen={paying} onClose={() => setPaying(false)} member={me} dues={st.dues} fee={cfg.fee} isSelf />
      {me.role === 'admin' && (
        <FundSettingsSheet isOpen={editingSettings} onClose={() => setEditingSettings(false)} current={cfg} />
      )}
      <AlertDialog
        isOpen={resetting}
        onOpenChange={setResetting}
        title="Reset demo data?"
        description="All cases, votes, payments, settings, notification preferences, and photos added in this browser will be replaced with the original demo data."
        actionLabel="Reset demo data"
        onAction={() => { resetDemo(); setResetting(false); }}
      />
    </VStack>
  );
}

const fieldStatus = (message?: string) => (message ? {type: 'error' as const, message} : undefined);

function FundSettingsSheet({
  isOpen,
  onClose,
  current,
}: {
  isOpen: boolean;
  onClose: () => void;
  current: FundSettings;
}) {
  const [draft, setDraft] = useState<FundSettings>(current);

  useEffect(() => {
    if (isOpen) setDraft(current);
  }, [isOpen, current]);

  const setField = <K extends keyof FundSettings>(k: K, val: number | undefined) =>
    setDraft((prev) => ({...prev, [k]: val ?? 0}));

  const feeError =
    draft.fee < 10 || draft.fee > 10_000 ? 'Must be between ₹10 and ₹10,000.' : undefined;
  const activeError =
    draft.activeAfter < 1 || draft.activeAfter > 36 ? 'Must be between 1 and 36 months.' : undefined;
  const minError =
    draft.caseMin < 100 || draft.caseMin > 1_000_000 ? 'Must be between ₹100 and ₹10,00,000.' : undefined;
  const capError =
    draft.caseCap < draft.caseMin
      ? `Must be at least ${inr(draft.caseMin)}.`
      : draft.caseCap > 5_000_000
        ? 'Must be at most ₹50,00,000.'
        : undefined;
  const pollError =
    draft.pollDays < 1 || draft.pollDays > 30 ? 'Must be between 1 and 30 days.' : undefined;

  const isInvalid = Boolean(feeError || activeError || minError || capError || pollError);

  const isDefault =
    draft.fee === DEFAULT_SETTINGS.fee &&
    draft.activeAfter === DEFAULT_SETTINGS.activeAfter &&
    draft.caseMin === DEFAULT_SETTINGS.caseMin &&
    draft.caseCap === DEFAULT_SETTINGS.caseCap &&
    draft.pollDays === DEFAULT_SETTINGS.pollDays;

  return (
    <ActionSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Fund settings"
      subtitle="Changes apply immediately. Poll duration applies to new polls opened afterward."
      submitLabel="Save settings"
      width={520}
      bottomSheetHeight="tall"
      isSubmitDisabled={isInvalid}
      onSubmit={() => act({type: 'updateSettings', settings: draft}, 'Fund settings updated')}
    >
      <Grid columns={{minWidth: 160}} gap={4}>
        <NumberInput
          label="Monthly subscription (₹)"
          value={draft.fee || undefined}
          onChange={(x) => setField('fee', x)}
          min={10}
          max={10_000}
          step={10}
          isIntegerOnly
          description="₹10 – ₹10,000 / month"
          status={fieldStatus(feeError)}
          isRequired
        />
        <NumberInput
          label="Active streak (months)"
          value={draft.activeAfter || undefined}
          onChange={(x) => setField('activeAfter', x)}
          min={1}
          max={36}
          step={1}
          isIntegerOnly
          description="1 – 36 continuous months"
          status={fieldStatus(activeError)}
          isRequired
        />
      </Grid>
      <Grid columns={{minWidth: 160}} gap={4}>
        <NumberInput
          label="Minimum case amount (₹)"
          value={draft.caseMin || undefined}
          onChange={(x) => setField('caseMin', x)}
          min={100}
          max={1_000_000}
          step={500}
          isIntegerOnly
          description="Minimum request allowed"
          status={fieldStatus(minError)}
          isRequired
        />
        <NumberInput
          label="Maximum case amount (₹)"
          value={draft.caseCap || undefined}
          onChange={(x) => setField('caseCap', x)}
          min={draft.caseMin || 100}
          max={5_000_000}
          step={5_000}
          isIntegerOnly
          description="Up to ₹50,00,000 (also capped by balance)"
          status={fieldStatus(capError)}
          isRequired
        />
      </Grid>
      <NumberInput
        label="Poll voting duration (days)"
        value={draft.pollDays || undefined}
        onChange={(x) => setField('pollDays', x)}
        min={1}
        max={30}
        step={1}
        isIntegerOnly
        description="1 – 30 days per voting round"
        status={fieldStatus(pollError)}
        isRequired
      />
      {!isDefault && (
        <HStack gap={2} hAlign="start">
          <Button
            label="Restore defaults"
            variant="ghost"
            size="sm"
            onClick={() => setDraft({...DEFAULT_SETTINGS})}
          />
        </HStack>
      )}
    </ActionSheet>
  );
}
