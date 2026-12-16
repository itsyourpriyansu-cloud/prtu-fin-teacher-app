import {useState} from 'react';
import {Avatar} from '@astryxdesign/core/Avatar';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Divider} from '@astryxdesign/core/Divider';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Layout';
import {Link} from '@astryxdesign/core/Link';
import {List, ListItem} from '@astryxdesign/core/List';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {StatusDot} from '@astryxdesign/core/StatusDot';
import {Text} from '@astryxdesign/core/Text';
import {Token, type TokenColor} from '@astryxdesign/core/Token';
import {
  BanknotesIcon,
  CameraIcon,
  CheckBadgeIcon,
  CheckCircleIcon,
  CheckIcon,
  ChevronRightIcon,
  ClipboardDocumentCheckIcon,
  DocumentArrowUpIcon,
  HandThumbDownIcon,
  HandThumbUpIcon,
  LockClosedIcon,
  PlusIcon,
  WalletIcon,
} from '@heroicons/react/24/outline';
import {LedgerRow, TransactionReceiptSheet} from './Ledger';
import {PaySheet} from './Members';
import {canViewPollResults, CATEGORY_LABEL, getSettings, inr, lastPoll, monthKey, tally, tasksFor, type TaskKind} from '../domain';
import {act, derive} from '../store';
import {ago, CATEGORY_PHOTO, MemberAvatar, photo, RoleToken, TreasuryBento, useMobileLayout} from '../ui';
import type {Case, DB, LedgerEntry, Member, Vote} from '../types';

const VOTE_LABEL: Record<Vote, string> = {yes: 'Yes', no: 'No', na: 'N/A'};

const TASK_STYLE: Record<TaskKind, {color: TokenColor; icon: typeof WalletIcon; context: string}> = {
  dues: {color: 'orange', icon: WalletIcon, context: 'Monthly subscription'},
  vote: {color: 'blue', icon: HandThumbUpIcon, context: 'Open poll'},
  approve: {color: 'purple', icon: CheckBadgeIcon, context: 'New request'},
  sanction: {color: 'purple', icon: CheckBadgeIcon, context: 'Awaiting sanction'},
  review: {color: 'orange', icon: ClipboardDocumentCheckIcon, context: 'Poll not passed'},
  evidence: {color: 'red', icon: DocumentArrowUpIcon, context: 'Evidence needed'},
  disburse: {color: 'green', icon: BanknotesIcon, context: 'Ready to disburse'},
  handover: {color: 'teal', icon: CameraIcon, context: 'Ready for handover'},
};

export function Home({db, me}: {db: DB; me: Member}) {
  const {balance, byId, status} = derive(db);
  const {isPhone, isCompact} = useMobileLayout();
  const cfg = getSettings(db);
  const st = status.get(me.id)!;
  const tasks = tasksFor(db, me, st);
  const [paying, setPaying] = useState(false);
  const [receipt, setReceipt] = useState<LedgerEntry | null>(null);

  const activeCount = [...status.values()].filter((s) => s.active).length;
  const activePct = db.members.length ? Math.round((activeCount / db.members.length) * 100) : 0;
  const thisMonthEntries = db.ledger.filter((e) => e.type === 'subscription' && e.month === monthKey());
  const thisMonth = thisMonthEntries.reduce((s, e) => s + e.amount, 0);
  const paidMonthPct = db.members.length ? Math.round((thisMonthEntries.length / db.members.length) * 100) : 0;
  const disbursedEntries = db.ledger.filter((e) => e.type === 'disbursement');
  const disbursed = -disbursedEntries.reduce((s, e) => s + e.amount, 0);
  const polls = db.cases.filter((c) => c.status === 'polling');
  const supportedPct = db.members.length ? Math.max(10, Math.round((db.cases.length / db.members.length) * 100)) : 10;
  const streakPct = Math.min(100, Math.round((st.streak / Math.max(1, cfg.activeAfter)) * 100));
  const recent = db.ledger.slice(-4).reverse();
  const hasOpenCase = db.cases.some((c) => c.memberId === me.id && c.status !== 'closed');
  const chevron = <Icon icon={ChevronRightIcon} size="sm" color="secondary" />;

  const quickAction =
    st.dues.length > 0 ? (
      <Button
        label={`Pay ${inr(st.dues.length * cfg.fee)}`}
        variant="primary"
        size={isPhone ? 'lg' : 'md'}
        width={isCompact ? 'full' : undefined}
        icon={<Icon icon={WalletIcon} />}
        onClick={() => setPaying(true)}
      />
    ) : st.active && !hasOpenCase ? (
      <Button
        label="New case"
        variant="primary"
        size={isPhone ? 'lg' : 'md'}
        width={isCompact ? 'full' : undefined}
        icon={<Icon icon={PlusIcon} />}
        href="#/cases/new"
      />
    ) : undefined;

  const greetingHeader = isCompact ? (
    <VStack gap={3} hAlign="stretch">
      <VStack gap={1}>
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Text color="secondary">Namaste</Text>
          <RoleToken role={me.role} />
        </HStack>
        <Heading level={1} type="display-3" textWrap="balance">{me.name.split(' ')[0]}</Heading>
      </VStack>
      {quickAction}
    </VStack>
  ) : (
    <HStack gap={3} vAlign="end" wrap="wrap">
      <StackItem size="fill">
        <VStack gap={1}>
          <HStack gap={2} vAlign="center" wrap="wrap">
            <Text color="secondary">Namaste</Text>
            <RoleToken role={me.role} />
          </HStack>
          <Heading level={1} type="display-3" textWrap="balance">{me.name.split(' ')[0]}</Heading>
        </VStack>
      </StackItem>
      {quickAction}
    </HStack>
  );

  return (
    <VStack gap={isPhone ? 5 : 6}>
      {greetingHeader}

      <TreasuryBento
        featured={{
          label: 'Welfare fund balance',
          value: inr(balance),
          delta: `+${inr(thisMonth)}`,
          deltaColor: 'green',
          trend: 'up',
          sub: `${thisMonthEntries.length} subscriptions collected this month · Open ledger`,
          href: '#/ledger',
          isMaskToggleable: true,
        }}
        kpis={[
          {
            label: 'Active teachers',
            value: String(activeCount),
            delta: `${activePct}%`,
            deltaColor: 'green',
            trend: 'up',
            sub: `of ${db.members.length} enrolled`,
            href: '#/members',
          },
          {
            label: 'Disbursed',
            value: inr(disbursed),
            delta: `${disbursedEntries.length} cases`,
            deltaColor: 'blue',
            sub: 'Total welfare paid out',
            href: '#/cases',
          },
          {
            label: 'Open polls',
            value: String(polls.length),
            delta: polls.length > 0 ? 'Live' : 'Quiet',
            deltaColor: polls.length > 0 ? 'green' : 'default',
            sub: `${db.cases.filter((c) => c.status !== 'closed').length} active cases`,
            href: '#/cases',
          },
          {
            label: 'Your dues',
            value: inr(st.dues.length * cfg.fee),
            delta: st.dues.length > 0 ? `${st.dues.length} due` : 'Paid',
            deltaColor: st.dues.length > 0 ? 'orange' : 'green',
            sub: `${st.streak} mo streak · ${st.active ? 'Active' : 'Building'}`,
            onClick: st.dues.length > 0 ? () => setPaying(true) : undefined,
            href: st.dues.length > 0 ? undefined : '#/me',
          },
        ]}
        chartTitle="Participation"
        chartSubtitle="Enrolled teachers to active voters & cases"
        highlightLabel="Active rate"
        highlightValue={`${activePct}%`}
        highlightDelta={`${activeCount}/${db.members.length}`}
        highlightColor="green"
        stages={[
          {label: 'Enrolled', value: String(db.members.length), pct: 100},
          {label: 'Active', value: String(activeCount), pct: activePct},
          {label: 'Paid mo.', value: String(thisMonthEntries.length), pct: paidMonthPct},
          {label: 'Cases', value: String(db.cases.length), pct: supportedPct},
        ]}
        gauge={{
          title: 'Your membership',
          value: `${st.streak} mo`,
          valueLabel: st.active ? 'Active member' : `of ${cfg.activeAfter} mo needed`,
          pct: streakPct,
          footerLabel: st.dues.length > 0 ? 'Current dues' : 'Eligibility',
          footerValue: st.dues.length > 0 ? inr(st.dues.length * cfg.fee) : st.active ? 'Voting unlocked' : `${Math.max(0, cfg.activeAfter - st.streak)} mo left`,
          href: '#/me',
        }}
        mobileCollapsibleCharts={{
          title: 'Participation & membership streak',
          summary: `${activePct}% active teachers · Your streak: ${st.streak} mo`,
        }}
      />

      {tasks.length > 0 && (
        <VStack gap={3}>
          <HStack gap={2} vAlign="center">
            <Heading level={2}>Needs your attention</Heading>
            <Badge label={String(tasks.length)} variant="orange" />
          </HStack>
          <Card variant="gpay-poll" padding={0}>
            <List hasDividers density="spacious">
              {tasks.map((t, i) => {
                const kase = t.caseId ? db.cases.find((x) => x.id === t.caseId) : undefined;
                const applicant = kase ? byId.get(kase.memberId) : undefined;
                const meta = TASK_STYLE[t.kind];
                const isDues = t.kind === 'dues';
                return (
                  <ListItem
                    key={`${t.href}-${i}`}
                    align={isPhone ? 'start' : 'center'}
                    startContent={
                      applicant ? (
                        <MemberAvatar id={applicant.id} name={applicant.name} size="md" tooltip={false} />
                      ) : (
                        <Card variant={isDues ? 'yellow' : 'muted'} width={40} height={40} padding={0}>
                          <HStack width="100%" height="100%" hAlign="center" vAlign="center">
                            <Icon icon={meta.icon} size="sm" color={isDues ? 'warning' : 'accent'} />
                          </HStack>
                        </Card>
                      )
                    }
                    label={
                      <Text weight="semibold" textWrap="pretty">
                        {kase ? kase.title : 'Monthly subscription dues'}
                      </Text>
                    }
                    description={
                      <VStack gap={1}>
                        <Text type="supporting" color="secondary" textWrap="pretty">
                          {applicant
                            ? `${applicant.name} · ${meta.context}`
                            : t.sub ?? meta.context}
                        </Text>
                        {isPhone && (
                          <HStack gap={2} vAlign="center" wrap="wrap">
                            <Token
                              size="sm"
                              color={meta.color}
                              icon={<Icon icon={meta.icon} size="xsm" color="inherit" />}
                              label={t.cta}
                            />
                            {t.amount !== undefined && (
                              <Text weight="bold" hasTabularNumbers textWrap="nowrap">
                                {inr(t.amount)}
                              </Text>
                            )}
                          </HStack>
                        )}
                      </VStack>
                    }
                    endContent={
                      isPhone ? (
                        chevron
                      ) : (
                        <HStack gap={2} vAlign="center">
                          <VStack gap={1} hAlign="end">
                            {t.amount !== undefined && (
                              <Text weight="bold" hasTabularNumbers textWrap="nowrap">
                                {inr(t.amount)}
                              </Text>
                            )}
                            <Token
                              size="sm"
                              color={meta.color}
                              icon={<Icon icon={meta.icon} size="xsm" color="inherit" />}
                              label={t.cta}
                            />
                          </VStack>
                          {chevron}
                        </HStack>
                      )
                    }
                    onClick={isDues ? () => setPaying(true) : undefined}
                    href={isDues ? undefined : t.href}
                  />
                );
              })}
            </List>
          </Card>
        </VStack>
      )}

      <VStack gap={3}>
        <HStack gap={2} vAlign="center">
          <StackItem size="fill">
            <HStack gap={2} vAlign="center">
              <Heading level={2}>Voting now</Heading>
              {polls.length > 0 && <Badge label={String(polls.length)} variant="blue" />}
            </HStack>
          </StackItem>
          <Link href="#/cases" color="secondary">All cases</Link>
        </HStack>
        {polls.length ? (
          <VStack gap={3}>
            {polls.map((c) => (
              <GPayPollCard
                key={c.id}
                c={c}
                applicant={byId.get(c.memberId)}
                me={me}
                isActiveMember={st.active}
              />
            ))}
          </VStack>
        ) : (
          <Card padding={5}>
            <EmptyState
              isCompact
              icon={<Icon icon={CheckCircleIcon} size="md" color="success" />}
              title="No open polls"
              description="New requests appear here once approved for voting."
            />
          </Card>
        )}
      </VStack>

      <VStack gap={3}>
        <HStack gap={2} vAlign="center">
          <StackItem size="fill"><Heading level={2}>Recent activity</Heading></StackItem>
          <Link href="#/ledger" color="secondary">Full ledger</Link>
        </HStack>
        <Card padding={0} elevation="low">
          <List hasDividers density="spacious">
            {recent.map((e) => <LedgerRow key={e.id} db={db} e={e} when={ago(e.at)} onSelect={() => setReceipt(e)} />)}
          </List>
        </Card>
      </VStack>

      <PaySheet isOpen={paying} onClose={() => setPaying(false)} member={me} dues={st.dues} fee={cfg.fee} isSelf />
      <TransactionReceiptSheet db={db} entry={receipt} onClose={() => setReceipt(null)} />
    </VStack>
  );
}

/** Google Pay–inspired welfare poll card: person-first header with prominent tabular amount, sleek consensus rail, and full-width pill actions. */
function GPayPollCard({
  c,
  applicant,
  me,
  isActiveMember,
}: {
  c: Case;
  applicant?: Member;
  me: Member;
  isActiveMember: boolean;
}) {
  const {isPhone} = useMobileLayout();
  const p = lastPoll(c)!;
  const showResults = canViewPollResults(me.role);
  const t = showResults ? tally(p) : undefined;
  const counted = t ? t.yes + t.no : 0;
  const totalVotes = t ? counted + t.na : 0;
  const yesPct = t && counted ? Math.round((t.yes / counted) * 100) : 0;
  const isPassing = yesPct > 50;
  const myVote = p.votes[me.id];
  const isOwn = c.memberId === me.id;
  const isOpen = new Date().toISOString() < p.endsAt;
  const canQuickVote = isActiveMember && !isOwn && isOpen;

  const castVote = (v: Vote) => {
    if (myVote === v) return;
    act(
      {type: 'vote', caseId: c.id, vote: v},
      {
        text: myVote ? `Vote updated to ${VOTE_LABEL[v]} on #${c.no}` : `Voted ${VOTE_LABEL[v]} on #${c.no}`,
        tone: 'success',
        uniqueId: `vote-${c.id}`,
        action: {label: 'Open case', href: `#/cases/${c.id}`},
      },
    );
  };

  return (
    <Card variant="gpay-poll" padding={0}>
      <VStack gap={0}>
        <List density="spacious">
          <ListItem
            href={`#/cases/${c.id}`}
            align={isPhone ? 'start' : 'center'}
            startContent={
              applicant ? (
                <MemberAvatar id={applicant.id} name={applicant.name} size="md" tooltip={false} />
              ) : (
                <Avatar src={photo(CATEGORY_PHOTO[c.category])} name={c.title} shape="rounded" size="md" tooltip={false} />
              )
            }
            label={
              <Text weight="semibold" textWrap="pretty">
                {c.title}
              </Text>
            }
            description={
              <VStack gap={1}>
                <Text type="supporting" color="secondary" textWrap="pretty">
                  {applicant ? `${applicant.name} · ` : ''}{CATEGORY_LABEL[c.category]}
                </Text>
                {isPhone && (
                  <HStack gap={2} vAlign="center" wrap="wrap">
                    <Text size="lg" weight="bold" hasTabularNumbers textWrap="nowrap">
                      {inr(c.amount)}
                    </Text>
                    <Text type="supporting" color="secondary" textWrap="nowrap">
                      · Ends {ago(p.endsAt)}
                    </Text>
                  </HStack>
                )}
              </VStack>
            }
            endContent={
              isPhone ? (
                <Icon icon={ChevronRightIcon} size="sm" color="secondary" />
              ) : (
                <HStack gap={1.5} vAlign="center">
                  <VStack gap={0} hAlign="end">
                    <Text size="lg" weight="bold" hasTabularNumbers textWrap="nowrap">
                      {inr(c.amount)}
                    </Text>
                    <Text type="supporting" color="secondary" textWrap="nowrap">
                      Ends {ago(p.endsAt)}
                    </Text>
                  </VStack>
                  <Icon icon={ChevronRightIcon} size="sm" color="secondary" />
                </HStack>
              )
            }
          />
        </List>

        <VStack paddingInline={4} paddingBlockStart={1} paddingBlockEnd={4} gap={2}>
          {showResults ? (
            <>
              <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
                <HStack gap={1.5} vAlign="center" wrap="wrap">
                  <StatusDot
                    variant={isPassing ? 'success' : 'warning'}
                    label={isPassing ? 'Leading to pass' : 'Below 50%'}
                  />
                  <Text type="supporting" weight="semibold" hasTabularNumbers>
                    {yesPct}% Yes
                  </Text>
                  <Text type="supporting" color="secondary" hasTabularNumbers>
                    · {totalVotes} vote{totalVotes === 1 ? '' : 's'}
                  </Text>
                </HStack>
                <HStack gap={2} vAlign="center">
                  {myVote && (
                    <HStack gap={1} vAlign="center">
                      <Icon icon={CheckCircleIcon} size="xsm" color="success" />
                      <Text type="supporting" color="accent" weight="medium">
                        Voted {VOTE_LABEL[myVote]}
                      </Text>
                    </HStack>
                  )}
                  <Token
                    size="sm"
                    color="purple"
                    icon={<Icon icon={LockClosedIcon} size="xsm" color="inherit" />}
                    label="Admin only"
                  />
                </HStack>
              </HStack>
              <ProgressBar
                label={`${yesPct}% Yes`}
                isLabelHidden
                value={yesPct}
                max={100}
                variant={isPassing ? 'success' : 'warning'}
              />
            </>
          ) : (
            <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
              <HStack gap={1.5} vAlign="center">
                <StatusDot variant="accent" isPulsing label="Secret ballot open" />
                <Text type="supporting" color="secondary" textWrap="pretty">
                  Vote independently · results visible to Admin only
                </Text>
              </HStack>
              {myVote && (
                <HStack gap={1} vAlign="center">
                  <Icon icon={CheckCircleIcon} size="xsm" color="success" />
                  <Text type="supporting" color="accent" weight="medium">
                    Voted {VOTE_LABEL[myVote]}
                  </Text>
                </HStack>
              )}
            </HStack>
          )}
        </VStack>

        <Divider isFullBleed />

        <VStack paddingInline={4} paddingBlock={3} gap={2}>
          {canQuickVote ? (
            <>
              <Grid columns={3} gap={2}>
                <Button
                  label="Yes"
                  size={isPhone ? 'md' : 'sm'}
                  width="full"
                  variant={myVote === 'yes' ? 'primary' : 'secondary'}
                  icon={<Icon icon={myVote === 'yes' ? CheckIcon : HandThumbUpIcon} size="xsm" />}
                  aria-pressed={myVote === 'yes'}
                  onClick={() => castVote('yes')}
                />
                <Button
                  label="No"
                  size={isPhone ? 'md' : 'sm'}
                  width="full"
                  variant={myVote === 'no' ? 'destructive' : 'secondary'}
                  icon={<Icon icon={myVote === 'no' ? CheckIcon : HandThumbDownIcon} size="xsm" />}
                  aria-pressed={myVote === 'no'}
                  onClick={() => castVote('no')}
                />
                <Button
                  label="N/A"
                  size={isPhone ? 'md' : 'sm'}
                  width="full"
                  variant={myVote === 'na' ? 'primary' : 'secondary'}
                  icon={myVote === 'na' ? <Icon icon={CheckIcon} size="xsm" /> : undefined}
                  aria-pressed={myVote === 'na'}
                  onClick={() => castVote('na')}
                />
              </Grid>
              {isPhone && (
                <HStack hAlign="between" vAlign="center">
                  <Text type="supporting" color="secondary">
                    Tap Yes, No, or N/A to vote
                  </Text>
                  <Link href={`#/cases/${c.id}`} color="accent">Details</Link>
                </HStack>
              )}
            </>
          ) : (
            <HStack gap={2} vAlign="center" hAlign="between">
              <Text type="supporting" color="secondary">
                {isOwn ? 'Your welfare request' : !isActiveMember ? 'Active members can vote' : 'Voting closed'}
              </Text>
              <Link href={`#/cases/${c.id}`} color="accent">View case</Link>
            </HStack>
          )}
        </VStack>
      </VStack>
    </Card>
  );
}
