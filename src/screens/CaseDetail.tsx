import {useState} from 'react';
import {AlertDialog} from '@astryxdesign/core/AlertDialog';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Divider} from '@astryxdesign/core/Divider';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {FileInput} from '@astryxdesign/core/FileInput';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon, type IconType} from '@astryxdesign/core/Icon';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Layout';
import {Link} from '@astryxdesign/core/Link';
import {List, ListItem} from '@astryxdesign/core/List';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {Selector} from '@astryxdesign/core/Selector';
import {StatusDot} from '@astryxdesign/core/StatusDot';
import {Step, Stepper} from '@astryxdesign/core/Stepper';
import {Text} from '@astryxdesign/core/Text';
import {TextArea} from '@astryxdesign/core/TextArea';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Token, type TokenColor} from '@astryxdesign/core/Token';
import {
  AccountClock,
  AccountLock,
  AccountScanSearch,
  AccountUser1,
  BasicCancelContained,
  BasicCheck,
  BasicCheckCircle,
  BasicClose,
  BasicImageUpload,
  BasicShare1,
  CommunityClipboardCheck,
  CommunityFiles,
  CommunityHeart,
  CommunityThumbDown,
  CommunityThumbUp,
  FundSupportMoney,
} from 'finicon';
import {canViewPollResults, CATEGORY_LABEL, formatHistoryText, getSettings, inr, lastPoll, MANAGEMENT, OFFICE, ROLE_LABEL, tally} from '../domain';
import {formatPhone} from '../demoConfig';
import {act, derive, toast} from '../store';
import {ActionSheet, ago, asFiles, BackLink, CATEGORY_PHOTO, CaseBadge, CategoryToken, date, DocGallery, MemberAvatar, MetricTile, PhotoBanner, RoleToken, toDocs, useMobileLayout} from '../ui';
import type {Case, DB, Member, Poll, Vote} from '../types';

const VOTE_LABEL: Record<Vote, string> = {yes: 'Yes', no: 'No', na: 'N/A'};

const STEPS = ['Raised', 'Poll', 'Sanction', 'Disbursed', 'Handed over'];
const stepOf = (c: Case) =>
  c.status === 'closed' ? (c.closedAs === 'completed' ? 5 : c.closedAs === 'rejected' ? 0 : 1)
  : ({submitted: 0, polling: 1, review: 1, evidence: 1, sanction: 2, disbursement: 3, handover: 4} as const)[c.status];

const WAITING: Record<string, string> = {
  submitted: 'President / Secretary to approve it for voting',
  polling: 'active members to vote',
  review: 'management (President, Secretary, Committee) to review',
  evidence: 'the applicant to upload supporting evidence',
  sanction: 'President and Secretary to approve disbursement',
  disbursement: 'the Treasurer to release funds',
  handover: 'the Team to hand over the money and capture photos',
};

type SheetKind = 'approve' | 'reject' | 'askEvidence' | 'noEvidence' | 'evidence' | 'sanction' | 'disburse' | 'handover' | 'close';
const MODES = ['Bank transfer', 'UPI', 'Cheque', 'Cash'];

function historyEventMeta(text: string): {
  tag: string;
  color: TokenColor;
  icon: IconType;
} {
  if (/handed over/i.test(text)) return {tag: 'Handed over', color: 'green', icon: CommunityHeart};
  if (/disbursed/i.test(text)) return {tag: 'Disbursed', color: 'green', icon: FundSupportMoney};
  if (/not passed/i.test(text)) return {tag: 'Poll ended', color: 'gray', icon: AccountClock};
  if (/passed/i.test(text)) return {tag: 'Poll passed', color: 'green', icon: BasicCheckCircle};
  if (/poll round \d+ closed/i.test(text)) return {tag: 'Poll closed', color: 'gray', icon: AccountClock};
  if (/rejected|closed — no evidence/i.test(text)) return {tag: 'Closed', color: 'gray', icon: BasicCancelContained};
  if (/approved/i.test(text)) return {tag: 'Approved', color: 'gray', icon: CommunityClipboardCheck};
  if (/evidence requested/i.test(text)) return {tag: 'Evidence requested', color: 'orange', icon: AccountScanSearch};
  if (/evidence added/i.test(text)) return {tag: 'Evidence uploaded', color: 'gray', icon: BasicImageUpload};
  if (/poll round/i.test(text)) return {tag: 'Poll opened', color: 'gray', icon: AccountClock};
  return {tag: 'Case raised', color: 'gray', icon: CommunityFiles};
}

const fieldStatus = (message?: string) => (message ? {type: 'error' as const, message} : undefined);

export function CaseDetail({db, me, id}: {db: DB; me: Member; id: string}) {
  const {byId, status, balance} = derive(db);
  const {isPhone, isVeryNarrow, isLargeText} = useMobileLayout();
  const cfg = getSettings(db);
  const c = db.cases.find((x) => x.id === id);
  const [sheet, setSheet] = useState<SheetKind | null>(null);
  const [note, setNote] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [mode, setMode] = useState(MODES[0]);
  const [ref, setRef] = useState('');
  const [noteErr, setNoteErr] = useState<string | undefined>();
  const [refErr, setRefErr] = useState<string | undefined>();

  if (!c) {
    return (
      <VStack gap={5}>
        <BackLink href="#/cases" label="Cases" />
        <EmptyState headingLevel={1} title="This case doesn't exist" description="It may have been removed." actions={<Button label="Back to cases" variant="secondary" href="#/cases" />} />
      </VStack>
    );
  }

  const applicant = byId.get(c.memberId);
  const showPollResults = canViewPollResults(me.role);
  const own = c.memberId === me.id;
  const office = OFFICE.includes(me.role) && !own;
  const mgmt = MANAGEMENT.includes(me.role) && !own;
  const step = stepOf(c);
  const stopped = c.status === 'closed' && c.closedAs !== 'completed';
  const open = (k: SheetKind) => {
    setNote('');
    setFiles([]);
    setRef('');
    setNoteErr(undefined);
    setRefErr(undefined);
    setSheet(k);
  };
  const close = () => setSheet(null);
  const icon = (i: IconType) => <Icon icon={i} />;
  const evidencePrompt = c.status === 'evidence'
    ? [...c.history].reverse().find((h) => h.text.startsWith('Supporting evidence requested:'))?.text.replace('Supporting evidence requested: ', '')
    : undefined;

  const validateNote = (label: string) => {
    if (note.trim().length < 3) {
      setNoteErr(`Enter ${label} (at least 3 characters).`);
      return false;
    }
    setNoteErr(undefined);
    return true;
  };

  const insufficientFunds = balance < c.amount;

  const action = (() => {
    switch (c.status) {
      case 'submitted':
        return office && (
          isPhone ? (
            <VStack gap={2} hAlign="stretch">
              <Button label="Approve for poll" variant="primary" size="lg" width="full" icon={icon(CommunityClipboardCheck)} onClick={() => open('approve')} />
              <Button label="Reject" variant="secondary" size="lg" width="full" icon={icon(BasicClose)} onClick={() => open('reject')} />
            </VStack>
          ) : (
            <HStack gap={2} wrap="wrap">
              <Button label="Approve for poll" variant="primary" icon={icon(CommunityClipboardCheck)} onClick={() => open('approve')} />
              <Button label="Reject" variant="secondary" icon={icon(BasicClose)} onClick={() => open('reject')} />
            </HStack>
          )
        );
      case 'polling':
        return <VotePanel c={c} me={me} active={status.get(me.id)!.active} activeAfter={cfg.activeAfter} onClose={() => open('close')} />;
      case 'review':
        return mgmt && (
          isPhone ? (
            <VStack gap={2} hAlign="stretch">
              <Button label="Ask for evidence" variant="primary" size="lg" width="full" icon={icon(AccountScanSearch)} onClick={() => open('askEvidence')} />
              <Button label="Close — no evidence" variant="secondary" size="lg" width="full" onClick={() => open('noEvidence')} />
            </VStack>
          ) : (
            <HStack gap={2} wrap="wrap">
              <Button label="Ask for evidence" variant="primary" icon={icon(AccountScanSearch)} onClick={() => open('askEvidence')} />
              <Button label="Close — no evidence" variant="secondary" onClick={() => open('noEvidence')} />
            </HStack>
          )
        );
      case 'evidence':
        return own && <Button label="Upload supporting evidence" variant="primary" size={isPhone ? 'lg' : 'md'} width={isPhone ? 'full' : undefined} onClick={() => open('evidence')} />;
      case 'sanction': {
        const signed = c.sanction[me.role as 'president' | 'secretary'];
        return office && (signed
          ? <Text color="secondary">You approved this disbursement. Waiting for the {me.role === 'president' ? 'Secretary' : 'President'}.</Text>
          : <Button label="Approve disbursement" variant="primary" size={isPhone ? 'lg' : 'md'} width={isPhone ? 'full' : undefined} icon={icon(BasicCheck)} onClick={() => open('sanction')} />);
      }
      case 'disbursement':
        return me.role === 'treasurer' && !own && <Button label={`Disburse ${inr(c.amount)}`} variant="primary" size={isPhone ? 'lg' : 'md'} width={isPhone ? 'full' : undefined} icon={icon(FundSupportMoney)} onClick={() => open('disburse')} />;
      case 'handover':
        return me.role === 'committee' && !own && <Button label="Hand over & capture moments" variant="primary" size={isPhone ? 'lg' : 'md'} width={isPhone ? 'full' : undefined} icon={icon(BasicImageUpload)} onClick={() => open('handover')} />;
    }
  })();

  const hasHandoverImage = files.some((f) => f.type.startsWith('image/'));

  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      toast({text: `Case #${c.no} link copied to clipboard`, tone: 'info', uniqueId: `share-${c.id}`});
    } catch {
      toast({text: `Share URL: #/cases/${c.id}`, tone: 'info', uniqueId: `share-${c.id}`});
    }
  };

  return (
    <VStack gap={isPhone ? 5 : 6}>
      <HStack gap={2} vAlign="center" hAlign="between">
        <BackLink href="#/cases" label="Cases" />
        <Button label="Share" variant="ghost" size="sm" icon={<Icon icon={BasicShare1} />} onClick={copyShareLink} />
      </HStack>

      <PhotoBanner id={CATEGORY_PHOTO[c.category]} ratio={isPhone && (isVeryNarrow || isLargeText) ? 4 / 3 : 16 / 9} alt={CATEGORY_LABEL[c.category]} isPriority>
        <VStack gap={1}>
          <Text type="supporting" color="inherit">#{c.no} · {CATEGORY_LABEL[c.category]} · {date(c.createdAt)}</Text>
          <Heading level={1} color="inherit" textWrap="balance">{c.title}</Heading>
        </VStack>
      </PhotoBanner>

      <Card padding={isPhone ? 4 : 5} elevation="med">
        <VStack gap={4}>
          {isPhone ? (
            <VStack gap={2}>
              <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
                <Text type="supporting" color="secondary">Requested welfare support</Text>
                <Text type="supporting" color="secondary" hasTabularNumbers>Case #{c.no} · {date(c.createdAt)}</Text>
              </HStack>
              <Text type="display-2" weight="semibold" hasTabularNumbers textWrap="nowrap">{inr(c.amount)}</Text>
              <HStack gap={2} vAlign="center" wrap="wrap">
                <CaseBadge c={c} />
                <CategoryToken category={c.category} />
              </HStack>
            </VStack>
          ) : (
            <HStack gap={3} vAlign="start" wrap="wrap">
              <StackItem size="fill">
                <VStack gap={1}>
                  <Text type="supporting" color="secondary">Requested welfare support</Text>
                  <HStack gap={2} vAlign="center" wrap="wrap">
                    <Text type="display-2" weight="semibold" hasTabularNumbers textWrap="nowrap">{inr(c.amount)}</Text>
                    <CaseBadge c={c} />
                    <CategoryToken category={c.category} />
                  </HStack>
                </VStack>
              </StackItem>
              <VStack gap={0.5} hAlign="end">
                <Text type="supporting" color="secondary" hasTabularNumbers>Case #{c.no}</Text>
                <Text type="supporting" color="secondary">Raised {date(c.createdAt)}</Text>
              </VStack>
            </HStack>
          )}

          <Divider />

          {isPhone ? (
            <VStack gap={3}>
              <HStack gap={3} vAlign="center">
                {applicant && <MemberAvatar id={applicant.id} name={applicant.name} size="md" href={`#/members/${applicant.id}`} />}
                <StackItem size="fill">
                  <VStack gap={0.5}>
                    <HStack gap={2} vAlign="center" wrap="wrap">
                      {applicant ? (
                        <Link href={`#/members/${applicant.id}`} color="primary">
                          <Text weight="semibold" color="inherit">{applicant.name}</Text>
                        </Link>
                      ) : (
                        <Text weight="semibold">Member</Text>
                      )}
                      {applicant && applicant.role !== 'member' && <RoleToken role={applicant.role} />}
                    </HStack>
                    <Text type="supporting" color="secondary" textWrap="pretty">
                      {applicant?.school} · {applicant?.district}
                      {applicant && (mgmt || own) ? ` · ${formatPhone(applicant.phone)}` : ''}
                    </Text>
                  </VStack>
                </StackItem>
              </HStack>
              <Card variant="muted" padding={3} width="100%">
                <HStack gap={2} vAlign="center">
                  <Icon icon={AccountUser1} size="sm" color="secondary" />
                  <VStack gap={0}>
                    <Text weight="semibold">{c.beneficiary}</Text>
                    <Text type="supporting" color="secondary">Beneficiary · {c.relation}</Text>
                  </VStack>
                </HStack>
              </Card>
            </VStack>
          ) : (
            <HStack gap={3} vAlign="center" wrap="wrap">
              {applicant && <MemberAvatar id={applicant.id} name={applicant.name} size="lg" href={`#/members/${applicant.id}`} />}
              <StackItem size="fill">
                <VStack gap={0.5}>
                  <HStack gap={2} vAlign="center" wrap="wrap">
                    {applicant ? (
                      <Link href={`#/members/${applicant.id}`} color="primary">
                        <Text weight="semibold" color="inherit">{applicant.name}</Text>
                      </Link>
                    ) : (
                      <Text weight="semibold">Member</Text>
                    )}
                    {applicant && applicant.role !== 'member' && <RoleToken role={applicant.role} />}
                  </HStack>
                  <Text type="supporting" color="secondary">
                    {applicant?.school} · {applicant?.district}
                    {applicant && (mgmt || own) ? ` · ${formatPhone(applicant.phone)}` : ''}
                  </Text>
                </VStack>
              </StackItem>
              <Card variant="muted" padding={3}>
                <HStack gap={2} vAlign="center">
                  <Icon icon={AccountUser1} size="sm" color="secondary" />
                  <VStack gap={0}>
                    <Text size="sm" weight="medium">{c.beneficiary}</Text>
                    <Text type="supporting" color="secondary">Beneficiary · {c.relation}</Text>
                  </VStack>
                </HStack>
              </Card>
            </HStack>
          )}

          <Divider />

          <VStack gap={2}>
            <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
              <Text type="supporting" color="secondary">Case progress</Text>
              <Text type="supporting" color="secondary" hasTabularNumbers>
                {c.status === 'closed'
                  ? c.closedAs === 'completed'
                    ? 'All 5 stages complete'
                    : 'Closed'
                  : `Stage ${Math.min(step + 1, STEPS.length)} of ${STEPS.length} · ${STEPS[Math.min(step, STEPS.length - 1)]}`}
              </Text>
            </HStack>
            <Stepper
              activeStep={step}
              label="Case progress"
              density="compact"
              horizontalOptions={{minimumStepWidth: 72, collapsedVariant: 'withLabel'}}
            >
              {STEPS.map((s, i) => <Step key={s} step={i} label={s} status={stopped && i === step ? 'error' : undefined} />)}
            </Stepper>
          </VStack>
        </VStack>
      </Card>

      <Card variant="default" padding={isPhone ? 4 : 5} elevation={action ? 'med' : 'low'}>
        <VStack gap={3}>
          <Heading level={2}>{c.status === 'closed' ? 'Outcome' : action ? 'Your action' : 'Status'}</Heading>
          {evidencePrompt && (
            <Banner status="warning" title="Evidence requested by management" description={evidencePrompt} />
          )}
          {c.status === 'closed' ? (
            <Banner
              status={c.closedAs === 'completed' ? 'success' : c.closedAs === 'rejected' ? 'error' : 'warning'}
              title={
                c.closedAs === 'completed'
                  ? 'Support completed'
                  : c.closedAs === 'rejected'
                    ? 'Case rejected'
                    : 'Closed — no evidence'
              }
              description={
                c.closedAs === 'completed'
                  ? `${inr(c.amount)} handed over ${c.handover ? ago(c.handover.at) : ''}.`
                  : c.history[c.history.length - 1]?.text
              }
            />
          ) : (
            action || (
              <HStack gap={2} vAlign="center">
                <Icon icon={AccountClock} size="sm" color="secondary" />
                <Text color="secondary">Waiting for {WAITING[c.status]}.</Text>
              </HStack>
            )
          )}
          {c.status === 'sanction' && (
            <List density="compact">
              {(['president', 'secretary'] as const).map((r) => (
                <ListItem
                  key={r}
                  label={ROLE_LABEL[r]}
                  description={c.sanction[r] ? byId.get(c.sanction[r]!)?.name : 'Pending approval'}
                  startContent={<Icon icon={c.sanction[r] ? BasicCheck : AccountClock} size="sm" color={c.sanction[r] ? 'success' : 'secondary'} />}
                />
              ))}
            </List>
          )}
        </VStack>
      </Card>

      {c.polls.length > 0 && showPollResults && (
        <VStack gap={3}>
          <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
            <Heading level={2}>Poll results{c.polls.length > 1 ? ` · round ${c.polls.length}` : ''}</Heading>
            <Token
              size="sm"
              color="gray"
              icon={<Icon icon={AccountLock} size="xsm" color="inherit" />}
              label="Admin only"
            />
          </HStack>
          <PollResult p={lastPoll(c)!} eligible={[...status.values()].filter((s) => s.active).length - (status.get(c.memberId)?.active ? 1 : 0)} />
          {c.polls.slice(0, -1).map((p) => (
            <Text key={p.round} type="supporting" color="secondary">
              Round {p.round}: {p.result?.yes} yes · {p.result?.no} no · {p.result?.na} N/A · {p.result?.passed ? 'passed' : 'not passed'}
            </Text>
          ))}
        </VStack>
      )}

      <Card padding={isPhone ? 4 : 5} elevation="low">
        <VStack gap={4}>
          <VStack gap={2}>
            <Heading level={2}>About this request</Heading>
            <Text as="p" display="block" textWrap="pretty">{c.description}</Text>
          </VStack>

          <Divider />

          <VStack gap={3}>
            <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
              <HStack gap={2} vAlign="center">
                <Heading level={3}>Documents &amp; photos</Heading>
                <Badge label={String(c.docs.length)} variant="blue" />
              </HStack>
              <Token
                size="sm"
                color="gray"
                icon={<Icon icon={AccountLock} size="xsm" color="inherit" />}
                label="View-only protected"
              />
            </HStack>
            <DocGallery
              docs={c.docs}
              viewerName={me.name}
              caseRef={{
                no: c.no,
                title: c.title,
                beneficiary: c.beneficiary,
                relation: c.relation,
                amount: c.amount,
                category: c.category,
                applicantName: applicant?.name,
                applicantSchool: applicant?.school,
                applicantDistrict: applicant?.district,
              }}
            />
          </VStack>
        </VStack>
      </Card>

      {(c.payout || c.handover) && (
        <VStack gap={3}>
          <Heading level={2}>Disbursement</Heading>
          <Card padding={isPhone ? 4 : 5} elevation="low">
            <MetadataList label={{position: isPhone ? 'top' : 'start'}}>
              {c.payout && <MetadataListItem label="Paid via">{c.payout.mode}</MetadataListItem>}
              {c.payout && <MetadataListItem label="Reference">{c.payout.ref}</MetadataListItem>}
              {c.payout && <MetadataListItem label="Released by">{byId.get(c.payout.by)?.name} · {date(c.payout.at)}</MetadataListItem>}
              {c.handover && <MetadataListItem label="Handed over by">{byId.get(c.handover.by)?.name} · {date(c.handover.at)}</MetadataListItem>}
              {c.handover && <MetadataListItem label="Notes">{c.handover.note}</MetadataListItem>}
            </MetadataList>
          </Card>
        </VStack>
      )}

      <VStack gap={3}>
        <HStack gap={2} vAlign="center">
          <Heading level={2}>Case history</Heading>
          <Badge label={String(c.history.length)} variant="neutral" />
        </HStack>
        <Card padding={isPhone ? 0 : 2} elevation="low">
          <List hasDividers density="spacious">
            {[...c.history].reverse().map((h, i) => {
              const actor = h.by === 'system' ? undefined : byId.get(h.by);
              const displayText = formatHistoryText(h.text, me.role);
              const meta = historyEventMeta(displayText);
              const actorName = h.by === 'system' ? 'Automatic system' : actor?.name ?? 'PRTU Member';
              const actorRole = actor ? ROLE_LABEL[actor.role] : 'System';
              return (
                <ListItem
                  key={`${h.at}-${i}`}
                  align={isPhone ? 'start' : 'center'}
                  startContent={
                    actor ? (
                      <MemberAvatar id={actor.id} name={actor.name} size="md" tooltip={false} />
                    ) : (
                      <Card variant="muted" width={36} height={36} padding={0}>
                        <HStack width="100%" height="100%" hAlign="center" vAlign="center">
                          <Icon icon={meta.icon} size="sm" color="accent" />
                        </HStack>
                      </Card>
                    )
                  }
                  label={
                    <VStack gap={1.5}>
                      <HStack gap={2} vAlign="center" wrap="wrap">
                        <Token
                          size="sm"
                          color={meta.color}
                          icon={<Icon icon={meta.icon} size="xsm" color="inherit" />}
                          label={meta.tag}
                        />
                        <Text type="supporting" color="secondary" textWrap="pretty">{actorName} · {actorRole}</Text>
                      </HStack>
                      <Text weight="medium" textWrap="pretty">{displayText}</Text>
                      {isPhone && (
                        <Text type="supporting" color="secondary">
                          {date(h.at)} · {ago(h.at)}
                        </Text>
                      )}
                    </VStack>
                  }
                  endContent={
                    isPhone ? undefined : (
                      <VStack gap={0.5} hAlign="end">
                        <Text type="supporting" color="secondary" textWrap="nowrap">{date(h.at)}</Text>
                        <Text type="supporting" color="secondary" textWrap="nowrap">{ago(h.at)}</Text>
                      </VStack>
                    )
                  }
                />
              );
            })}
          </List>
        </Card>
      </VStack>

      <ActionSheet
        isOpen={sheet === 'approve'}
        title="Approve case for poll?"
        subtitle={`Opens a ${cfg.pollDays}-day member vote immediately.`}
        submitLabel="Approve & open poll"
        purpose="info"
        bottomSheetHeight="hug"
        onClose={close}
        onSubmit={() => act({type: 'approve', caseId: c.id}, `Case #${c.no} approved — voting is now open`)}
      >
        <Text textWrap="pretty">
          Active members will be notified to vote Yes, No, or N/A on {applicant?.name}&apos;s request for {inr(c.amount)}.
        </Text>
      </ActionSheet>

      <ActionSheet
        isOpen={sheet === 'reject'}
        title="Reject case"
        subtitle="The case will be closed and the applicant will see your reason."
        isDanger
        submitLabel="Reject case"
        bottomSheetHeight="hug"
        onClose={close}
        onSubmit={() => {
          if (!validateNote('a reason for rejection')) return false;
          return act({type: 'reject', caseId: c.id, note}, {text: `Case #${c.no} rejected`, tone: 'info'});
        }}
      >
        <NoteField note={note} setNote={(s) => { setNote(s); setNoteErr(undefined); }} label="Reason for rejection" error={noteErr} />
      </ActionSheet>

      <ActionSheet
        isOpen={sheet === 'askEvidence'}
        title="Ask for supporting evidence"
        subtitle="After the applicant uploads it, the case goes back to a new poll."
        submitLabel="Send request"
        bottomSheetHeight="hug"
        onClose={close}
        onSubmit={() => {
          if (!validateNote('what evidence is needed')) return false;
          return act({type: 'requestEvidence', caseId: c.id, note}, 'Evidence requested from applicant');
        }}
      >
        <NoteField note={note} setNote={(s) => { setNote(s); setNoteErr(undefined); }} label="What evidence is needed?" error={noteErr} />
      </ActionSheet>

      <ActionSheet
        isOpen={sheet === 'noEvidence'}
        title="Close case — no evidence"
        subtitle="This closes the case permanently without support."
        isDanger
        submitLabel="Close case"
        bottomSheetHeight="hug"
        onClose={close}
        onSubmit={() => {
          if (!validateNote('a reason for closing')) return false;
          return act({type: 'closeNoEvidence', caseId: c.id, note}, {text: `Case #${c.no} closed`, tone: 'info'});
        }}
      >
        <NoteField note={note} setNote={(s) => { setNote(s); setNoteErr(undefined); }} label="Reason" error={noteErr} />
      </ActionSheet>

      <ActionSheet
        isOpen={sheet === 'evidence'}
        title="Upload supporting evidence"
        subtitle="Attach at least one photo or PDF document to re-open voting."
        submitLabel="Submit & re-open poll"
        bottomSheetHeight="tall"
        isSubmitDisabled={files.length === 0}
        onClose={close}
        onSubmit={async () => {
          if (!validateNote('a short note for members')) return false;
          return act({type: 'submitEvidence', caseId: c.id, note, docs: await toDocs(files, 'evidence', me.id)}, 'Evidence submitted — voting re-opened');
        }}
      >
        <NoteField note={note} setNote={(s) => { setNote(s); setNoteErr(undefined); }} label="Note for members" error={noteErr} />
        <FileInput label="Evidence files" description="At least 1 image or PDF required (up to 6 files)" value={files} onChange={(f) => setFiles(asFiles(f))} isMultiple maxFiles={6} accept="image/*,.pdf" mode="dropzone" isRequired />
      </ActionSheet>

      <ActionSheet
        isOpen={sheet === 'sanction'}
        title="Approve disbursement"
        submitLabel="Approve disbursement"
        purpose="info"
        bottomSheetHeight="hug"
        onClose={close}
        onSubmit={() => act({type: 'sanction', caseId: c.id}, 'Disbursement approved')}
      >
        <Text textWrap="pretty">Approve releasing {inr(c.amount)} to {applicant?.name} for case #{c.no}? Both the President and the Secretary must approve.</Text>
      </ActionSheet>

      <AlertDialog
        isOpen={sheet === 'close'}
        onOpenChange={(o) => !o && close()}
        title="Close poll early?"
        description="Voting will stop immediately and the votes cast so far will be counted. This cannot be undone."
        actionLabel="Close poll now"
        actionVariant="destructive"
        onAction={() => {
          if (act({type: 'closePoll', caseId: c.id}, {text: 'Poll closed and votes counted', tone: 'info'})) close();
        }}
      />

      <ActionSheet
        isOpen={sheet === 'disburse'}
        title={`Disburse ${inr(c.amount)}`}
        subtitle={
          insufficientFunds
            ? `Available balance is ${inr(balance)}.`
            : `Fund balance ${inr(balance)} → ${inr(balance - c.amount)} after this payment.`
        }
        submitLabel="Confirm disbursement"
        isSubmitDisabled={insufficientFunds}
        errorMessage={
          insufficientFunds
            ? `Insufficient fund balance (${inr(balance)} available for ${inr(c.amount)} request).`
            : undefined
        }
        onClose={close}
        onSubmit={() => {
          if (ref.trim().length < 4) {
            setRefErr('Enter a transaction reference (at least 4 characters).');
            return false;
          }
          setRefErr(undefined);
          return act(
            {type: 'disburse', caseId: c.id, mode, ref},
            {
              text: `${inr(c.amount)} disbursed and recorded in ledger`,
              tone: 'success',
              action: {label: 'View ledger', href: '#/ledger'},
            },
          );
        }}
      >
        <Selector label="Payment mode" value={mode} onChange={(x) => x && setMode(x)} options={MODES} />
        <TextInput
          label="Transaction reference"
          value={ref}
          onChange={(x) => { setRef(x); setRefErr(undefined); }}
          placeholder="e.g. NEFT-SBIN-48213"
          description="Minimum 4 characters (UTR, NEFT, or cheque no.)"
          status={fieldStatus(refErr)}
          isRequired
        />
      </ActionSheet>

      <ActionSheet
        isOpen={sheet === 'handover'}
        title="Hand over & capture moments"
        subtitle="At least one photo of the handover is required to close this case."
        submitLabel="Complete & close case"
        bottomSheetHeight="tall"
        isSubmitDisabled={!hasHandoverImage}
        onClose={close}
        onSubmit={async () => {
          if (!validateNote('handover notes')) return false;
          return act({type: 'handover', caseId: c.id, note, docs: await toDocs(files, 'handover', me.id)}, 'Case completed and closed');
        }}
      >
        <NoteField note={note} setNote={(s) => { setNote(s); setNoteErr(undefined); }} label="Handover notes" error={noteErr} />
        <FileInput label="Handover photos" description="Upload at least 1 photo (JPG, PNG, WebP)" value={files} onChange={(f) => setFiles(asFiles(f))} isMultiple maxFiles={6} accept="image/*" mode="dropzone" isRequired />
      </ActionSheet>
    </VStack>
  );
}

function NoteField({note, setNote, label, error}: {note: string; setNote: (s: string) => void; label: string; error?: string}) {
  return <TextArea label={label} rows={3} value={note} onChange={setNote} status={fieldStatus(error)} isRequired />;
}

function VotePanel({c, me, active, activeAfter, onClose}: {c: Case; me: Member; active: boolean; activeAfter: number; onClose: () => void}) {
  const p = lastPoll(c)!;
  const mine = p.votes[me.id];
  const ended = new Date().toISOString() >= p.endsAt;
  const canClose = OFFICE.includes(me.role) && c.memberId !== me.id;
  return (
    <VStack gap={3}>
      {c.memberId === me.id ? (
        <Text color="secondary">You cannot vote on your own case. Voting ends {ago(p.endsAt)}.</Text>
      ) : !active ? (
        <Banner status="info" title="Only active members can vote" description={`Members become active after ${activeAfter} continuous month${activeAfter === 1 ? '' : 's'} paid.`} endContent={<Link href="#/me">Your membership</Link>} />
      ) : ended ? (
        <Text color="secondary">Voting has ended. Results are visible to Admin only.</Text>
      ) : (
        <>
          <VStack gap={1}>
            <Text textWrap="pretty">
              {mine
                ? `Your vote: ${VOTE_LABEL[mine]}. You can change it until voting ends ${ago(p.endsAt)}.`
                : `Review the request details and documents below, then vote before voting ends ${ago(p.endsAt)}.`}
            </Text>
            <Text type="supporting" color="secondary">
              Secret ballot — voting results and tallies are visible to Admin only so every member decides independently.
            </Text>
          </VStack>
          <Grid columns={{minWidth: 96, max: 3}} gap={2}>
            {(['yes', 'no', 'na'] as const).map((v) => (
              <Button
                key={v}
                label={VOTE_LABEL[v]}
                size="lg"
                variant={mine === v ? 'primary' : 'secondary'}
                icon={v === 'na' ? undefined : <Icon icon={v === 'yes' ? CommunityThumbUp : CommunityThumbDown} />}
                aria-pressed={mine === v}
                onClick={() =>
                  mine !== v &&
                  act(
                    {type: 'vote', caseId: c.id, vote: v},
                    {
                      text: mine ? `Vote updated to ${VOTE_LABEL[v]}` : `Vote recorded (${VOTE_LABEL[v]})`,
                      tone: 'success',
                      uniqueId: `vote-${c.id}`,
                    },
                  )
                }
              />
            ))}
          </Grid>
        </>
      )}
      {(canClose || me.role === 'admin') && (
        <HStack gap={2} wrap="wrap">
          {canClose && <Button label="Close poll now" variant="secondary" size="sm" onClick={onClose} />}
          {me.role === 'admin' && !ended && <Button label="Simulate member votes (demo)" variant="secondary" size="sm" onClick={() => act({type: 'simulateVotes', caseId: c.id}, {text: 'Simulated votes added', tone: 'info', uniqueId: `sim-${c.id}`})} />}
        </HStack>
      )}
    </VStack>
  );
}

function PollResult({p, eligible}: {p: Poll; eligible: number}) {
  const {isPhone, isVeryNarrow, isLargeText} = useMobileLayout();
  const t = p.result ?? tally(p);
  const counted = t.yes + t.no;
  const yes = counted ? Math.round((t.yes / counted) * 100) : 0;
  const barVariant = p.result
    ? (p.result.passed ? 'success' : 'error')
    : yes > 50 ? 'success' : 'warning';
  const statusLine = p.result
    ? (p.result.passed ? 'Passed' : 'Did not pass')
    : counted === 0 ? 'Waiting for first votes'
    : yes > 50 ? 'Currently above 50% pass line'
    : 'Currently below 50% pass line';

  return (
    <Card padding={isPhone ? 4 : 5}>
      <VStack gap={4}>
        <HStack gap={2} vAlign="center">
          <StackItem size="fill">
            <HStack gap={1.5} vAlign="center">
              <StatusDot variant={barVariant} label={statusLine} />
              <Text weight="semibold">{statusLine}</Text>
            </HStack>
          </StackItem>
          <Text weight="semibold" hasTabularNumbers>{yes}% Yes</Text>
        </HStack>
        <ProgressBar
          label="Yes share of Yes + No votes"
          isLabelHidden
          value={yes}
          max={100}
          variant={barVariant}
          marks={[{value: 50, label: 'Pass line'}]}
        />
        <Grid columns={isPhone ? (isVeryNarrow || isLargeText ? 1 : 2) : {minWidth: 110, max: 4}} gap={3}>
          <MetricTile label="Yes" value={`${t.yes} (${yes}%)`} variant="green" />
          <MetricTile label="No" value={`${t.no} (${counted ? 100 - yes : 0}%)`} variant="red" />
          <MetricTile label="N/A" value={t.na} variant="gray" />
          <MetricTile label="Turnout" value={`${counted + t.na} / ${eligible}`} variant="blue" />
        </Grid>
        <Text type="supporting" color="secondary" textWrap="pretty">
          {p.result
            ? `Closed ${date(p.result.closedAt)} — ${p.result.passed ? 'Passed' : 'Not passed'}`
            : `Ends ${ago(p.endsAt)} · passes if Yes is more than 50% of Yes + No (N/A not counted)`}
        </Text>
      </VStack>
    </Card>
  );
}
