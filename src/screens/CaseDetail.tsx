import {useMemo, useState} from 'react';
import {AlertDialog} from '@astryxdesign/core/AlertDialog';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {BottomSheet} from '@astryxdesign/core/BottomSheet';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Divider} from '@astryxdesign/core/Divider';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {FileInput} from '@astryxdesign/core/FileInput';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon, type IconType} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {HStack, Layout, LayoutContent, StackItem, VStack} from '@astryxdesign/core/Layout';
import {Link} from '@astryxdesign/core/Link';
import {List, ListItem} from '@astryxdesign/core/List';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import type {DropdownMenuOption} from '@astryxdesign/core/DropdownMenu';
import {MoreMenu} from '@astryxdesign/core/MoreMenu';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {RadioList, RadioListItem} from '@astryxdesign/core/RadioList';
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
  BasicMore,
  BasicShare1,
  CommunityClipboardCheck,
  CommunityFiles,
  CommunityHeart,
  CommunityThumbDown,
  CommunityThumbUp,
  FundSupportMoney,
  TradeChevronRight,
} from 'finicon';
import {canViewPollResults, CATEGORY_LABEL, formatHistoryText, getSettings, inr, lastPoll, MANAGEMENT, OFFICE, ROLE_LABEL, tally} from '../domain';
import {formatPhone} from '../demoConfig';
import {act, derive, toast} from '../store';
import {
  ActionSheet,
  ago,
  asFiles,
  BackLink,
  caseLabel,
  caseTone,
  CATEGORY_ICON,
  CATEGORY_PHOTO,
  CaseBadge,
  CategoryToken,
  date,
  DocGallery,
  formatShortDate,
  IconPlate,
  MemberAvatar,
  MetricTile,
  NeutralChip,
  PhotoBanner,
  PollCard,
  RoleToken,
  SectionHeader,
  StatusPill,
  StickyActions,
  toDocs,
  useMobileLayout,
  useMobileNavBar,
  type SuccessStateProps,
} from '../ui';
import type {Case, DB, Member, Poll, Vote} from '../types';

const VOTE_LABEL: Record<Vote, string> = {yes: 'Yes', no: 'No', na: 'N/A'};

const STEPS = ['Raised', 'Poll', 'Sanction', 'Disbursed', 'Handed over'];
const stepOf = (c: Case) =>
  c.status === 'closed' ? (c.closedAs === 'completed' ? 5 : c.closedAs === 'rejected' ? 0 : 1)
  : ({submitted: 0, polling: 1, review: 1, evidence: 1, sanction: 2, disbursement: 3, handover: 4} as const)[c.status];

const WAITING: Record<string, string> = {
  submitted: 'the President or Secretary to review',
  polling: 'active members to vote',
  review: 'management (President, Secretary, Committee) to review',
  evidence: 'the applicant to upload supporting documents',
  sanction: 'the President and Secretary to approve disbursement',
  disbursement: 'the Treasurer to release funds',
  handover: 'the Committee team to record handover and photos',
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
  if (/evidence requested/i.test(text)) return {tag: 'Documents requested', color: 'orange', icon: AccountScanSearch};
  if (/evidence added/i.test(text)) return {tag: 'Documents uploaded', color: 'gray', icon: BasicImageUpload};
  if (/poll round/i.test(text)) return {tag: 'Vote opened', color: 'gray', icon: AccountClock};
  return {tag: 'Case raised', color: 'gray', icon: CommunityFiles};
}

const fieldStatus = (message?: string) => (message ? {type: 'error' as const, message} : undefined);

export function CaseDetail({db, me, id}: {db: DB; me: Member; id: string}) {
  const {byId, status, balance} = derive(db);
  const {isPhone, isVeryNarrow} = useMobileLayout();
  const cfg = getSettings(db);
  const c = db.cases.find((x) => x.id === id);
  const [sheet, setSheet] = useState<SheetKind | null>(null);
  const [note, setNote] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [mode, setMode] = useState(MODES[0]);
  const [ref, setRef] = useState('');
  const [noteErr, setNoteErr] = useState<string | undefined>();
  const [refErr, setRefErr] = useState<string | undefined>();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [aboutExpanded, setAboutExpanded] = useState(false);
  const [disburseSuccess, setDisburseSuccess] = useState<SuccessStateProps | null>(null);
  const [handoverSuccess, setHandoverSuccess] = useState<SuccessStateProps | null>(null);

  const applicant = c ? byId.get(c.memberId) : undefined;
  const showPollResults = canViewPollResults(me.role);
  const own = c ? c.memberId === me.id : false;
  const office = OFFICE.includes(me.role) && !own;
  const mgmt = MANAGEMENT.includes(me.role) && !own;
  const currentPoll = c ? lastPoll(c) : undefined;
  const pollEnded = currentPoll ? new Date().toISOString() >= currentPoll.endsAt : false;
  const canClosePoll = Boolean(c && c.status === 'polling' && OFFICE.includes(me.role) && !own);
  const canSimulate = Boolean(c && c.status === 'polling' && me.role === 'admin' && !pollEnded);

  const shareCase = async () => {
    if (!c) return;
    const shareText = `Case #${c.no} · ${inr(c.amount)} · ${caseLabel(c)}`;
    if (typeof navigator !== 'undefined' && 'share' in navigator && typeof navigator.share === 'function') {
      try {
        await navigator.share({title: c.title, text: shareText, url: location.href});
        return;
      } catch {
        // user cancelled or unavailable — fall back to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(location.href);
      toast({text: `Case #${c.no} link copied to clipboard`, tone: 'info', uniqueId: `share-${c.id}`});
    } catch {
      toast({text: `Share URL: #/cases/${c.id}`, tone: 'info', uniqueId: `share-${c.id}`});
    }
  };

  const open = (k: SheetKind) => {
    setNote('');
    setFiles([]);
    setRef('');
    setNoteErr(undefined);
    setRefErr(undefined);
    setDisburseSuccess(null);
    setHandoverSuccess(null);
    setSheet(k);
  };
  const close = () => {
    setSheet(null);
    setDisburseSuccess(null);
    setHandoverSuccess(null);
  };

  const navMoreItems: DropdownMenuOption[] = useMemo(() => {
    if (!c) return [];
    const items: DropdownMenuOption[] = [];
    if (canClosePoll) {
      items.push({
        id: 'close-poll',
        label: 'Close poll now',
        onClick: () => open('close'),
      });
    }
    if (canSimulate) {
      items.push({
        id: 'simulate-votes',
        label: 'Simulate member votes (demo)',
        onClick: () =>
          act(
            {type: 'simulateVotes', caseId: c.id},
            {text: 'Simulated votes added', tone: 'info', uniqueId: `sim-${c.id}`},
          ),
      });
    }
    return items;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c?.id, canClosePoll, canSimulate]);

  const phoneTrailing = useMemo(() => {
    if (!isPhone || !c) return undefined;
    return (
      <HStack gap={1} vAlign="center">
        <IconButton
          label="Share case"
          tooltip="Share"
          variant="secondary"
          size="md"
          icon={<Icon icon={BasicShare1} />}
          onClick={shareCase}
        />
        {navMoreItems.length > 0 && (
          <MoreMenu
            items={navMoreItems}
            label="More options"
            presentation="bottom-sheet"
            variant="secondary"
            size="md"
            icon={<Icon icon={BasicMore} />}
          />
        )}
      </HStack>
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPhone, c?.id, c?.no, c?.title, c?.status, navMoreItems]);

  useMobileNavBar({
    backHref: '#/cases',
    backLabel: 'Cases',
    inlineTitle: c ? `Case #${c.no}` : 'Case',
    trailingAction: phoneTrailing,
  });

  if (!c) {
    return (
      <VStack gap={5}>
        {!isPhone && <BackLink href="#/cases" label="Cases" />}
        <Card variant="group" padding={6}>
          <EmptyState
            headingLevel={1}
            title="This case doesn't exist"
            description="It may have been removed."
            actions={<Button label="Back to cases" variant="secondary" href="#/cases" />}
          />
        </Card>
      </VStack>
    );
  }

  const step = stepOf(c);
  const stopped = c.status === 'closed' && c.closedAs !== 'completed';
  const icon = (i: IconType) => <Icon icon={i} />;
  const evidencePrompt = c.status === 'evidence'
    ? [...c.history].reverse().find((h) => h.text.startsWith('Supporting evidence requested:'))?.text.replace('Supporting evidence requested: ', '')
    : undefined;
  const eligibleVoters = [...status.values()].filter((s) => s.active).length - (status.get(c.memberId)?.active ? 1 : 0);

  const validateNote = (label: string) => {
    if (note.trim().length < 3) {
      setNoteErr(`Enter ${label} (at least 3 characters).`);
      return false;
    }
    setNoteErr(undefined);
    return true;
  };

  const insufficientFunds = balance < c.amount;
  const hasHandoverImage = files.some((f) => f.type.startsWith('image/'));

  const desktopAction = (() => {
    switch (c.status) {
      case 'submitted':
        return office && (
          <HStack gap={2} wrap="wrap">
            <Button label="Approve for vote" variant="primary" icon={icon(CommunityClipboardCheck)} onClick={() => open('approve')} />
            <Button label="Reject" variant="secondary" icon={icon(BasicClose)} onClick={() => open('reject')} />
          </HStack>
        );
      case 'polling':
        return <VotePanel c={c} me={me} active={status.get(me.id)!.active} activeAfter={cfg.activeAfter} onClose={() => open('close')} />;
      case 'review':
        return mgmt && (
          <HStack gap={2} wrap="wrap">
            <Button label="Ask for documents" variant="primary" icon={icon(AccountScanSearch)} onClick={() => open('askEvidence')} />
            <Button label="Close without support" variant="secondary" onClick={() => open('noEvidence')} />
          </HStack>
        );
      case 'evidence':
        return own && <Button label="Upload documents" variant="primary" onClick={() => open('evidence')} />;
      case 'sanction': {
        const signed = c.sanction[me.role as 'president' | 'secretary'];
        return office && (signed
          ? <Text color="secondary">You approved. Waiting for the {me.role === 'president' ? 'Secretary' : 'President'}.</Text>
          : <Button label="Approve disbursement" variant="primary" icon={icon(BasicCheck)} onClick={() => open('sanction')} />);
      }
      case 'disbursement':
        return me.role === 'treasurer' && !own && <Button label={`Disburse ${inr(c.amount)}`} variant="primary" icon={icon(FundSupportMoney)} onClick={() => open('disburse')} />;
      case 'handover':
        return me.role === 'committee' && !own && <Button label="Record handover" variant="primary" icon={icon(BasicImageUpload)} onClick={() => open('handover')} />;
    }
  })();

  // Phone C21 sticky bar: the ONE role+stage action visible without scrolling (fixes F-17)
  const phoneSticky = (() => {
    switch (c.status) {
      case 'submitted':
        return office ? (
          <StickyActions
            secondary={<Button label="Reject" variant="secondary" size="lg" width="full" onClick={() => open('reject')} />}
            primary={<Button label="Approve for vote" variant="primary" size="lg" width="full" onClick={() => open('approve')} />}
          />
        ) : null;
      case 'review':
        return mgmt ? (
          <StickyActions
            secondary={<Button label="Close case" variant="secondary" size="lg" width="full" onClick={() => open('noEvidence')} />}
            primary={<Button label="Ask for documents" variant="primary" size="lg" width="full" onClick={() => open('askEvidence')} />}
          />
        ) : null;
      case 'evidence':
        return own ? (
          <StickyActions
            primary={<Button label="Upload documents" variant="primary" size="lg" width="full" onClick={() => open('evidence')} />}
          />
        ) : null;
      case 'sanction': {
        const signed = c.sanction[me.role as 'president' | 'secretary'];
        return office && !signed ? (
          <StickyActions
            primary={<Button label="Approve disbursement" variant="primary" size="lg" width="full" onClick={() => open('sanction')} />}
          />
        ) : null;
      }
      case 'disbursement':
        return me.role === 'treasurer' && !own ? (
          <StickyActions
            primary={<Button label={`Disburse ${inr(c.amount)}`} variant="primary" size="lg" width="full" onClick={() => open('disburse')} />}
          />
        ) : null;
      case 'handover':
        return me.role === 'committee' && !own ? (
          <StickyActions
            primary={<Button label="Record handover" variant="primary" size="lg" width="full" onClick={() => open('handover')} />}
          />
        ) : null;
      default:
        return null;
    }
  })();

  const pillLabel =
    c.status === 'polling' && currentPoll
      ? `Voting open · closes ${formatShortDate(currentPoll.endsAt)}`
      : caseLabel(c);

  const sheets = (
    <>
      <ActionSheet
        isOpen={sheet === 'approve'}
        title="Approve for vote?"
        subtitle={`Opens a ${cfg.pollDays}-day member vote immediately.`}
        submitLabel="Approve and open vote"
        purpose="info"
        bottomSheetHeight="hug"
        onClose={close}
        onSubmit={() => act({type: 'approve', caseId: c.id}, `Vote opened for ${cfg.pollDays} day${cfg.pollDays === 1 ? '' : 's'}`)}
      >
        <Text textWrap="pretty">
          Members vote for {cfg.pollDays} day{cfg.pollDays === 1 ? '' : 's'}. You can&apos;t edit the case after this.
        </Text>
      </ActionSheet>

      <ActionSheet
        isOpen={sheet === 'reject'}
        title="Reject this case?"
        subtitle="The applicant sees your reason."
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
        title="Ask for documents"
        subtitle="After the applicant uploads them, the case reopens for a vote."
        submitLabel="Send request"
        bottomSheetHeight="hug"
        onClose={close}
        onSubmit={() => {
          if (!validateNote('what documents are needed')) return false;
          return act({type: 'requestEvidence', caseId: c.id, note}, 'Documents requested from applicant');
        }}
      >
        <NoteField note={note} setNote={(s) => { setNote(s); setNoteErr(undefined); }} label="Note to applicant" error={noteErr} />
      </ActionSheet>

      <ActionSheet
        isOpen={sheet === 'noEvidence'}
        title="Close without support?"
        subtitle="This closes the case permanently."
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
        title="Upload documents"
        subtitle="Attach at least one photo or PDF to reopen voting."
        submitLabel="Submit and reopen vote"
        bottomSheetHeight="hug"
        isSubmitDisabled={files.length === 0}
        onClose={close}
        onSubmit={async () => {
          if (!validateNote('a short note for members')) return false;
          return act({type: 'submitEvidence', caseId: c.id, note, docs: await toDocs(files, 'evidence', me.id)}, 'Documents submitted — vote reopened');
        }}
      >
        <NoteField note={note} setNote={(s) => { setNote(s); setNoteErr(undefined); }} label="Note for members" error={noteErr} />
        <FileInput label="Supporting documents" description="At least 1 image or PDF required (up to 6 files)" value={files} onChange={(f) => setFiles(asFiles(f))} isMultiple maxFiles={6} accept="image/*,.pdf" mode="dropzone" isRequired />
      </ActionSheet>

      <ActionSheet
        isOpen={sheet === 'sanction'}
        title="Approve disbursement?"
        submitLabel="Approve disbursement"
        purpose="info"
        bottomSheetHeight="hug"
        onClose={close}
        review={
          <Card variant="group" padding={4}>
            <VStack gap={2}>
              <Text type="display-2" weight="semibold" hasTabularNumbers>{inr(c.amount)}</Text>
              <MetadataList label={{position: 'start'}}>
                <MetadataListItem label="Beneficiary">{c.beneficiary} ({c.relation})</MetadataListItem>
                <MetadataListItem label="Applicant">{applicant?.name ?? 'Member'}</MetadataListItem>
                <MetadataListItem label="Fund balance now">{inr(balance)}</MetadataListItem>
              </MetadataList>
            </VStack>
          </Card>
        }
        onSubmit={() => act({type: 'sanction', caseId: c.id}, 'Disbursement approved')}
      >
        <Text type="supporting" color="secondary" textWrap="pretty">
          Both the President and the Secretary must approve before the Treasurer can release funds.
        </Text>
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
        submitLabel={`Disburse ${inr(c.amount)}`}
        isSubmitDisabled={insufficientFunds}
        keepOpenOnSuccess
        success={disburseSuccess}
        errorMessage={
          insufficientFunds
            ? `Insufficient fund balance (${inr(balance)} available for ${inr(c.amount)} request).`
            : undefined
        }
        review={
          <Card variant="group" padding={4}>
            <VStack gap={2}>
              <Text type="display-2" weight="semibold" hasTabularNumbers>{inr(c.amount)}</Text>
              <Text type="supporting" color="secondary" hasTabularNumbers>
                {insufficientFunds
                  ? `Available balance is ${inr(balance)}.`
                  : `Fund balance ${inr(balance)} → ${inr(balance - c.amount)}`}
              </Text>
              <Text type="supporting" color="secondary">
                To {c.beneficiary} · Case #{c.no}
              </Text>
            </VStack>
          </Card>
        }
        onClose={close}
        onSubmit={() => {
          if (ref.trim().length < 4) {
            setRefErr('Enter a transaction reference (at least 4 characters).');
            return false;
          }
          setRefErr(undefined);
          const ok = act(
            {type: 'disburse', caseId: c.id, mode, ref},
            {
              text: `${inr(c.amount)} disbursed and recorded in ledger`,
              tone: 'success',
              action: {label: 'View ledger', href: '#/ledger'},
            },
          );
          if (ok) {
            const trimmedRef = ref.trim();
            setDisburseSuccess({
              title: `${inr(c.amount)} disbursed`,
              subtitle: `Paid to ${c.beneficiary} via ${mode} · Case #${c.no}`,
              timestamp: formatShortDate(new Date().toISOString()),
              reference: trimmedRef,
              shareText: `PRTU Welfare · ${inr(c.amount)} disbursed for Case #${c.no} (${c.beneficiary}) via ${mode} · Ref ${trimmedRef}`,
              doneLabel: 'Done',
              secondaryLabel: 'View ledger',
              secondaryHref: '#/ledger',
              onDone: close,
            });
          }
          return ok;
        }}
      >
        {isPhone ? (
          <RadioList label="Payment method" value={mode} onChange={setMode}>
            {MODES.map((m) => (
              <RadioListItem key={m} value={m} label={m} />
            ))}
          </RadioList>
        ) : (
          <Selector label="Payment mode" value={mode} onChange={(x) => x && setMode(x)} options={MODES} />
        )}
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
        title="Record handover"
        subtitle="At least one handover photo is required to complete this case."
        submitLabel="Complete and close case"
        bottomSheetHeight="hug"
        isSubmitDisabled={!hasHandoverImage}
        keepOpenOnSuccess
        success={handoverSuccess}
        onClose={close}
        onSubmit={async () => {
          if (!validateNote('handover notes')) return false;
          const ok = act(
            {type: 'handover', caseId: c.id, note, docs: await toDocs(files, 'handover', me.id)},
            'Case completed and closed',
          );
          if (ok) {
            setHandoverSuccess({
              title: `Case #${c.no} completed`,
              subtitle: `${inr(c.amount)} handed over to ${c.beneficiary}.`,
              timestamp: formatShortDate(new Date().toISOString()),
              doneLabel: 'Done',
              onDone: close,
            });
          }
          return ok;
        }}
      >
        <NoteField note={note} setNote={(s) => { setNote(s); setNoteErr(undefined); }} label="Handover notes" error={noteErr} />
        <FileInput label="Handover photos" description="Upload at least 1 photo (JPG, PNG, WebP)" value={files} onChange={(f) => setFiles(asFiles(f))} isMultiple maxFiles={6} accept="image/*" mode="dropzone" isRequired />
      </ActionSheet>
    </>
  );

  if (isPhone) {
    const pad = isVeryNarrow ? 3 : 4;
    const isLongAbout = c.description.length > 180;
    return (
      <VStack gap={4}>
        {/* C34 16:9 photo without text overlay */}
        <PhotoBanner id={CATEGORY_PHOTO[c.category]} ratio={16 / 9} alt={CATEGORY_LABEL[c.category]} isPriority />

        {/* Category chip + date, h1 title, 40px amount, C15 status pill */}
        <VStack gap={2}>
          <HStack gap={2} vAlign="center" wrap="wrap">
            <NeutralChip icon={CATEGORY_ICON[c.category]} label={CATEGORY_LABEL[c.category]} />
            <Text type="supporting" color="secondary">· Raised {formatShortDate(c.createdAt)}</Text>
          </HStack>
          <Heading level={1} type="display-2" textWrap="balance">{c.title}</Heading>
          <Text type="display-1" weight="semibold" hasTabularNumbers textWrap="nowrap">{inr(c.amount)}</Text>
          <HStack gap={2} vAlign="center" wrap="wrap">
            <StatusPill tone={caseTone(c)} label={pillLabel} isPulsing={c.status === 'polling'} />
          </HStack>
        </VStack>

        {/* C09 Applicant + Beneficiary */}
        <Card variant="group" padding={0}>
          <List hasDividers>
            <ListItem
              startContent={applicant ? <MemberAvatar id={applicant.id} name={applicant.name} size={40} tooltip={false} /> : <IconPlate icon={AccountUser1} size={40} />}
              label={<Text weight="semibold">Raised by {applicant?.name ?? 'Member'}</Text>}
              description={
                <Text type="supporting" color="secondary" textWrap="pretty">
                  {applicant?.school} · {applicant?.district}
                  {applicant && (mgmt || own) ? ` · ${formatPhone(applicant.phone)}` : ''}
                </Text>
              }
              endContent={applicant ? <Icon icon={TradeChevronRight} size="sm" color="secondary" /> : undefined}
              href={applicant ? `#/members/${applicant.id}` : undefined}
            />
            <ListItem
              startContent={<IconPlate icon={AccountUser1} tone="neutral" shape="circle" size={40} />}
              label={<Text weight="semibold">For {c.beneficiary}</Text>}
              description={<Text type="supporting" color="secondary">Beneficiary · {c.relation}</Text>}
            />
          </List>
        </Card>

        {evidencePrompt && (
          <Banner status="warning" title="Documents requested by management" description={evidencePrompt} />
        )}

        {/* C14 Poll card (polling stage) */}
        {c.status === 'polling' && (
          <VStack gap={2}>
            <SectionHeader title="Your vote" />
            <PollCard
              c={c}
              applicant={applicant}
              me={me}
              isActiveMember={status.get(me.id)!.active}
              activeAfter={cfg.activeAfter}
              eligibleCount={eligibleVoters}
              showHeader={false}
            />
          </VStack>
        )}

        {/* Closed outcome or status line or sanction sign-off status */}
        {c.status === 'closed' ? (
          <Banner
            status={c.closedAs === 'completed' ? 'success' : 'info'}
            title={
              c.closedAs === 'completed'
                ? 'Completed'
                : c.closedAs === 'rejected'
                  ? 'Not approved'
                  : 'Closed without support'
            }
            description={
              c.closedAs === 'completed'
                ? `${inr(c.amount)} handed over ${c.handover ? ago(c.handover.at) : ''}.`
                : formatHistoryText(c.history[c.history.length - 1]?.text ?? '', me.role)
            }
          />
        ) : c.status === 'sanction' ? (
          <VStack gap={2}>
            <SectionHeader title="Sanction approvals" />
            <Card variant="group" padding={0}>
              <List hasDividers>
                {(['president', 'secretary'] as const).map((r) => (
                  <ListItem
                    key={r}
                    label={<Text weight="semibold">{ROLE_LABEL[r]}</Text>}
                    description={c.sanction[r] ? byId.get(c.sanction[r]!)?.name : 'Pending approval'}
                    startContent={
                      <IconPlate
                        icon={c.sanction[r] ? BasicCheck : AccountClock}
                        tone={c.sanction[r] ? 'success' : 'neutral'}
                        size={36}
                      />
                    }
                  />
                ))}
              </List>
            </Card>
            {office && c.sanction[me.role as 'president' | 'secretary'] && (
              <Text type="supporting" color="secondary">
                You approved. Waiting for the {me.role === 'president' ? 'Secretary' : 'President'}.
              </Text>
            )}
          </VStack>
        ) : !phoneSticky && c.status !== 'polling' ? (
          <Card variant="group" padding={4}>
            <HStack gap={2} vAlign="center">
              <Icon icon={AccountClock} size="sm" color="secondary" />
              <Text type="supporting" color="secondary">Waiting for {WAITING[c.status]}.</Text>
            </HStack>
          </Card>
        ) : null}

        {/* Post-poll results (Admin only — strictly gated by canViewPollResults) */}
        {c.polls.length > 0 && showPollResults && c.status !== 'polling' && (
          <VStack gap={2}>
            <SectionHeader title={`Poll results${c.polls.length > 1 ? ` · round ${c.polls.length}` : ''}`} />
            <AdminPollBars p={lastPoll(c)!} eligible={eligibleVoters} />
            {c.polls.slice(0, -1).map((p) => (
              <Text key={p.round} type="supporting" color="secondary">
                Round {p.round}: {p.result?.yes} yes · {p.result?.no} no · {p.result?.na} N/A · {p.result?.passed ? 'passed' : 'not passed'}
              </Text>
            ))}
          </VStack>
        )}

        {/* C27 Vertical progress tracker + View full history sheet */}
        <VStack gap={2}>
          <SectionHeader title="Progress" actionLabel="View full history" onAction={() => setHistoryOpen(true)} />
          <Card variant="group" padding={4}>
            <Stepper orientation="vertical" activeStep={step} label="Case progress" density="compact">
              {STEPS.map((s, i) => (
                <Step key={s} step={i} label={s} status={stopped && i === step ? 'error' : undefined} />
              ))}
            </Stepper>
          </Card>
        </VStack>

        {/* About (expandable after 4 lines) */}
        <VStack gap={2}>
          <SectionHeader title="About" />
          <Card variant="group" padding={4}>
            <VStack gap={2} hAlign="start">
              <Text as="p" display="block" textWrap="pretty" maxLines={isLongAbout && !aboutExpanded ? 4 : 0}>
                {c.description}
              </Text>
              {isLongAbout && (
                <Button
                  label={aboutExpanded ? 'Show less' : 'Read more'}
                  variant="section-link"
                  size="md"
                  onClick={() => setAboutExpanded((x) => !x)}
                />
              )}
            </VStack>
          </Card>
        </VStack>

        {/* Documents */}
        <VStack gap={2}>
          <SectionHeader title="Documents" count={c.docs.length} />
          <Card variant="group" padding={4}>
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
          </Card>
        </VStack>

        {/* Disbursement */}
        {(c.payout || c.handover) && (
          <VStack gap={2}>
            <SectionHeader title="Disbursement" />
            <Card variant="group" padding={4}>
              <MetadataList label={{position: 'top'}}>
                {c.payout && <MetadataListItem label="Paid via">{c.payout.mode}</MetadataListItem>}
                {c.payout && <MetadataListItem label="Reference">{c.payout.ref}</MetadataListItem>}
                {c.payout && <MetadataListItem label="Released by">{byId.get(c.payout.by)?.name} · {date(c.payout.at)}</MetadataListItem>}
                {c.handover && <MetadataListItem label="Handed over by">{byId.get(c.handover.by)?.name} · {date(c.handover.at)}</MetadataListItem>}
                {c.handover && <MetadataListItem label="Notes">{c.handover.note}</MetadataListItem>}
              </MetadataList>
            </Card>
          </VStack>
        )}

        {/* C21 Sticky role+stage action bar */}
        {phoneSticky}

        {/* C27 Full history bottom sheet (preserves formatHistoryText redaction) */}
        <BottomSheet
          isOpen={historyOpen}
          onOpenChange={setHistoryOpen}
          label="Case history"
          purpose="info"
          height="capped"
          padding={0}
        >
          <Layout
            height="auto"
            header={
              <HStack gap={2} vAlign="center" hAlign="between" paddingInline={pad} paddingBlock={3}>
                <HStack width={72} hAlign="start">
                  <Button label="Done" variant="ghost" size="md" onClick={() => setHistoryOpen(false)} />
                </HStack>
                <StackItem size="fill">
                  <Heading level={2} justify="center">Case history</Heading>
                </StackItem>
                <HStack width={72} aria-hidden="true" />
              </HStack>
            }
            content={
              <LayoutContent padding={pad}>
                <Card variant="group" padding={0}>
                  <List hasDividers>
                    {[...c.history].reverse().map((h, i) => {
                      const actor = h.by === 'system' ? undefined : byId.get(h.by);
                      const displayText = formatHistoryText(h.text, me.role);
                      const meta = historyEventMeta(displayText);
                      const actorName = h.by === 'system' ? 'Automatic system' : actor?.name ?? 'PRTU Member';
                      return (
                        <ListItem
                          key={`${h.at}-${i}`}
                          align="start"
                          startContent={
                            actor ? (
                              <MemberAvatar id={actor.id} name={actor.name} size={36} tooltip={false} />
                            ) : (
                              <IconPlate icon={meta.icon} tone="neutral" size={36} />
                            )
                          }
                          label={<Text weight="medium" textWrap="pretty">{displayText}</Text>}
                          description={
                            <Text type="supporting" color="secondary">
                              {actorName} · {formatShortDate(h.at)}
                            </Text>
                          }
                        />
                      );
                    })}
                  </List>
                </Card>
              </LayoutContent>
            }
          />
        </BottomSheet>

        {sheets}
      </VStack>
    );
  }

  return (
    <VStack gap={6}>
      <HStack gap={2} vAlign="center" hAlign="between">
        <BackLink href="#/cases" label="Cases" />
        <Button label="Share" variant="ghost" size="sm" icon={<Icon icon={BasicShare1} />} onClick={shareCase} />
      </HStack>

      <PhotoBanner id={CATEGORY_PHOTO[c.category]} ratio={16 / 9} alt={CATEGORY_LABEL[c.category]} isPriority>
        <VStack gap={1}>
          <Text type="supporting" color="inherit">#{c.no} · {CATEGORY_LABEL[c.category]} · {date(c.createdAt)}</Text>
          <Heading level={1} color="inherit" textWrap="balance">{c.title}</Heading>
        </VStack>
      </PhotoBanner>

      <Card padding={5} elevation="med">
        <VStack gap={4}>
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

          <Divider />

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

      <Card variant="default" padding={5} elevation={desktopAction ? 'med' : 'low'}>
        <VStack gap={3}>
          <Heading level={2}>{c.status === 'closed' ? 'Outcome' : desktopAction ? 'Your action' : 'Status'}</Heading>
          {evidencePrompt && (
            <Banner status="warning" title="Documents requested by management" description={evidencePrompt} />
          )}
          {c.status === 'closed' ? (
            <Banner
              status={c.closedAs === 'completed' ? 'success' : 'info'}
              title={
                c.closedAs === 'completed'
                  ? 'Completed'
                  : c.closedAs === 'rejected'
                    ? 'Not approved'
                    : 'Closed without support'
              }
              description={
                c.closedAs === 'completed'
                  ? `${inr(c.amount)} handed over ${c.handover ? ago(c.handover.at) : ''}.`
                  : formatHistoryText(c.history[c.history.length - 1]?.text ?? '', me.role)
              }
            />
          ) : (
            desktopAction || (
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
          <PollResult p={lastPoll(c)!} eligible={eligibleVoters} />
          {c.polls.slice(0, -1).map((p) => (
            <Text key={p.round} type="supporting" color="secondary">
              Round {p.round}: {p.result?.yes} yes · {p.result?.no} no · {p.result?.na} N/A · {p.result?.passed ? 'passed' : 'not passed'}
            </Text>
          ))}
        </VStack>
      )}

      <Card padding={5} elevation="low">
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
          <Card padding={5} elevation="low">
            <MetadataList label={{position: 'start'}}>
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
        <Card padding={2} elevation="low">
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
                  align="center"
                  startContent={
                    actor ? (
                      <MemberAvatar id={actor.id} name={actor.name} size="md" tooltip={false} />
                    ) : (
                      <IconPlate icon={meta.icon} tone="neutral" size={36} />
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
                    </VStack>
                  }
                  endContent={
                    <VStack gap={0.5} hAlign="end">
                      <Text type="supporting" color="secondary" textWrap="nowrap">{date(h.at)}</Text>
                      <Text type="supporting" color="secondary" textWrap="nowrap">{ago(h.at)}</Text>
                    </VStack>
                  }
                />
              );
            })}
          </List>
        </Card>
      </VStack>

      {sheets}
    </VStack>
  );
}

/** C16 Admin-only poll bars (replaces 4 colored MetricTiles on phone). */
function AdminPollBars({p, eligible}: {p: Poll; eligible: number}) {
  const t = p.result ?? tally(p);
  const counted = t.yes + t.no;
  const total = counted + t.na;
  const yesPct = counted ? Math.round((t.yes / counted) * 100) : 0;
  const noPct = counted ? Math.round((t.no / counted) * 100) : 0;
  const naPct = total ? Math.round((t.na / total) * 100) : 0;

  return (
    <Card variant="group" padding={4}>
      <VStack gap={3}>
        <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
          <Text weight="semibold">
            {p.result ? (p.result.passed ? 'Passed' : 'Did not pass') : `${yesPct}% Yes`}
          </Text>
          <Text type="supporting" color="secondary" hasTabularNumbers>
            Turnout {total} / {eligible}
          </Text>
        </HStack>
        <VStack gap={1}>
          <HStack hAlign="between">
            <Text size="xsm" color="secondary">Yes</Text>
            <Text size="xsm" weight="semibold" hasTabularNumbers>{t.yes} ({yesPct}%)</Text>
          </HStack>
          <ProgressBar label="Yes votes" isLabelHidden value={yesPct} max={100} variant="success" marks={[{value: 50, label: 'Pass line'}]} />
        </VStack>
        <VStack gap={1}>
          <HStack hAlign="between">
            <Text size="xsm" color="secondary">No</Text>
            <Text size="xsm" weight="semibold" hasTabularNumbers>{t.no} ({noPct}%)</Text>
          </HStack>
          <ProgressBar label="No votes" isLabelHidden value={noPct} max={100} variant="neutral" />
        </VStack>
        <VStack gap={1}>
          <HStack hAlign="between">
            <Text size="xsm" color="secondary">Not applicable</Text>
            <Text size="xsm" weight="semibold" hasTabularNumbers>{t.na}</Text>
          </HStack>
          <ProgressBar label="N/A votes" isLabelHidden value={naPct} max={100} variant="neutral" />
        </VStack>
        <HStack gap={1} vAlign="center">
          <Icon icon={AccountLock} size="xsm" color="secondary" />
          <Text size="xsm" color="secondary">
            Visible to admins · {p.result ? `Closed ${date(p.result.closedAt)}` : `Ends ${ago(p.endsAt)}`}
          </Text>
        </HStack>
      </VStack>
    </Card>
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
    <Card padding={5}>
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
        <Grid columns={{minWidth: 110, max: 4}} gap={3}>
          <MetricTile label="Yes" value={`${t.yes} (${yes}%)`} variant="green" />
          <MetricTile label="No" value={`${t.no} (${counted ? 100 - yes : 0}%)`} variant="gray" />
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
