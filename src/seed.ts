import { addMonths, DEFAULT_SETTINGS, monthKey, monthLabel, FEE, POLL_DAYS, statusIndex, tally, passes, inr } from './domain';
import { DEMO_ACCOUNTS } from './demoConfig';
import type { Case, DB, Doc, LedgerEntry, Member, Poll, Role, Vote } from './types';

// Realistic 60-member PRTU Welfare dataset spanning all 8 case stages, all 7 categories,
// multi-round polls, all 3 closed outcomes, and attached photo/PDF documentation.
export function seed(now = new Date()): DB {
  let s = 42;
  const rnd = () => ((s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31); // deterministic data
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const nowKey = monthKey(now);
  const ago = (days: number) => new Date(+now - days * 864e5).toISOString();

  const first = [
    'Kiran', 'Madhavi', 'Suresh', 'Padma', 'Ramesh', 'Swapna', 'Naresh', 'Kavitha', 'Mahesh', 'Rajini',
    'Satish', 'Jyothi', 'Anil', 'Vani', 'Raju', 'Sridevi', 'Gopal', 'Hemalatha', 'Narsimha', 'Bhavani',
    'Chandra', 'Uma', 'Yadagiri', 'Sravani', 'Mallesh', 'Rekha', 'Prasad', 'Lalitha', 'Srinath', 'Sandhya',
  ];
  const last = ['Kumar', 'Rao', 'Devi', 'Goud', 'Reddy', 'Sharma', 'Naidu', 'Chary', 'Yadav', 'Varma', 'Raju', 'Murthy'];
  const districts = [
    'Hyderabad', 'Hanamkonda', 'Warangal', 'Karimnagar', 'Nizamabad', 'Khammam',
    'Nalgonda', 'Siddipet', 'Suryapet', 'Medak', 'Mahabubnagar', 'Adilabad', 'Rangareddy',
  ];
  const school = (d: string) => `${pick(['ZPHS', 'MPPS', 'MPUPS', 'Govt HS', 'TSMS'])} ${d}`;

  const members: Member[] = [];
  const add = (
    name: string,
    role: Role,
    tenure: number,
    fixedDistrict?: string,
    fixedSchool?: string,
    fixedPhone?: string,
  ) => {
    const district = fixedDistrict ?? pick(districts);
    members.push({
      id: `m${members.length + 1}`,
      name,
      role,
      phone: fixedPhone ?? `9${String(800000000 + members.length * 7919).padStart(9, '0')}`,
      school: fixedSchool ?? school(district),
      district,
      joined: addMonths(nowKey, -tenure),
    });
  };

  // Primary portal accounts (m1..m8) with memorable demo phone numbers (+91 98480 00001 – 00008)
  for (const acc of DEMO_ACCOUNTS) {
    add(acc.name, acc.role, acc.tenure, acc.district, acc.school, acc.phone);
  }

  while (members.length < 60) {
    add(
      `${pick(first)} ${pick(last)}`,
      'member',
      members.length <= 22 ? 14 + Math.floor(rnd() * 20) : 2 + Math.floor(rnd() * 34),
    );
  }

  const payModes = ['UPI', 'UPI', 'UPI', 'IMPS', 'Bank transfer'];
  const ledger: LedgerEntry[] = [
    {
      id: 'l0',
      at: ago(1100),
      type: 'opening',
      amount: 1_250_000,
      ref: 'PRTU-CORPUS-2023',
      note: 'Opening corpus carried forward (audited district collections)',
    },
  ];
  for (const m of members) {
    const i = +m.id.slice(1);
    const gap = i > 22 && rnd() < 0.15 ? addMonths(nowKey, -(2 + Math.floor(rnd() * 6))) : '';
    const lapsed = i > 22 && rnd() < 0.1;
    for (let k = m.joined; k <= nowKey; k = addMonths(k, 1)) {
      if (k === gap || (lapsed && k >= addMonths(nowKey, -2))) continue;
      if (k === nowKey && i > 8 && rnd() < 0.35) continue; // current month grace unpaid
      const [y, mo] = k.split('-').map(Number);
      const mode = pick(payModes);
      const seqNo = String(100000 + Math.floor(rnd() * 899999));
      ledger.push({
        id: `p${m.id}-${k}`,
        at: new Date(y, mo - 1, 3 + Math.floor(rnd() * 8), 10, Math.floor(rnd() * 55)).toISOString(),
        type: 'subscription',
        amount: FEE,
        memberId: m.id,
        month: k,
        ref: k >= addMonths(nowKey, -3) ? `PRTU-${mode === 'Bank transfer' ? 'NEFT' : mode}-${seqNo}` : undefined,
        note: `Subscription · ${monthLabel(k)} · ${mode}`,
        by: m.id,
      });
    }
  }

  const db: DB = { version: 1, seq: 120, settings: { ...DEFAULT_SETTINGS }, members, ledger, cases: [] };
  const active = [...statusIndex(db, nowKey)].filter(([, st]) => st.active).map(([id]) => id);

  const poll = (round: number, openedDays: number, yesRate: number, closed: boolean, applicant: string): Poll => {
    const votes: Record<string, Vote> = {};
    for (const id of active) {
      if (id === applicant || +id.slice(1) <= 8 || rnd() > 0.78) continue; // leave primary accounts free to vote
      const r = rnd();
      votes[id] = r < yesRate ? 'yes' : r < 0.92 ? 'no' : 'na';
    }
    const p: Poll = { round, openedAt: ago(openedDays), endsAt: ago(openedDays - POLL_DAYS), votes };
    if (closed) {
      const t = tally(p);
      p.result = { ...t, passed: passes(t), closedAt: p.endsAt };
    }
    return p;
  };

  const h = (days: number, by: string, text: string) => ({ at: ago(days), by, text });
  const pollLog = (p: Poll) =>
    h(
      Math.max(0.1, (Date.parse(p.openedAt) - +now) / -864e5 - POLL_DAYS),
      'system',
      `Poll round ${p.round} closed: ${p.result!.yes} yes · ${p.result!.no} no · ${p.result!.na} N/A — ${p.result!.passed ? 'passed' : 'not passed, sent to management'}`,
    );

  const defaultDocName: Record<Case['category'], string> = {
    medical: 'hospital-estimate.pdf',
    accident: 'accident-treatment-report.pdf',
    death: 'death-certificate.pdf',
    education: 'college-fee-demand.pdf',
    marriage: 'wedding-invitation-estimate.pdf',
    calamity: 'flood-damage-assessment.pdf',
    other: 'welfare-request-letter.pdf',
  };

  const kase = (
    no: number,
    memberId: string,
    created: number,
    v: Partial<Case> & Pick<Case, 'title' | 'category' | 'beneficiary' | 'relation' | 'amount' | 'description' | 'status'>,
    extraDocs: Doc[] = [],
  ): Case => ({
    id: `c${no}`,
    no,
    memberId,
    createdAt: ago(created),
    polls: [],
    sanction: {},
    docs: [
      { id: `d${no}`, name: defaultDocName[v.category], kind: 'request', at: ago(created), by: memberId },
      ...extraDocs,
    ],
    history: [],
    ...v,
  });

  const c1p = poll(1, 70, 0.84, true, 'm9');
  const c2p = poll(1, 50, 0.30, true, 'm10');
  const c3p = poll(1, 30, 0.80, true, 'm11');
  const c4p = poll(1, 22, 0.78, true, 'm12');
  const c5p = poll(1, 14, 0.86, true, 'm13');
  const c6p = poll(1, 18, 0.36, true, 'm7');
  const c7p = poll(1, 1, 0.74, false, 'm14');
  const c8p = poll(1, 10, 0.34, true, 'm15');
  const c10p1 = poll(1, 12, 0.22, true, 'm18');
  const c10p2 = poll(2, 0.8, 0.79, false, 'm18');
  const c11p = poll(1, 44, 0.88, true, 'm19');

  db.cases = [
    kase(
      1012,
      'm20',
      6,
      {
        title: 'Home interior painting & tiles',
        category: 'other',
        beneficiary: 'Self',
        relation: 'Self',
        amount: 30_000,
        status: 'closed',
        closedAs: 'rejected',
        description: 'Requesting financial support for painting and flooring upgrades at our family home before the festival.',
      },
    ),
    kase(
      1011,
      'm19',
      46,
      {
        title: 'Post-surgery recovery & school support',
        category: 'medical',
        beneficiary: 'Sujatha',
        relation: 'Spouse',
        amount: 55_000,
        status: 'closed',
        closedAs: 'completed',
        polls: [c11p],
        sanction: { president: 'm2', secretary: 'm3' },
        payout: { mode: 'UPI', ref: 'UPI-HDFC-884120', at: ago(38), by: 'm4' },
        handover: { note: 'Handed over at ZPHS campus in the presence of district PRTU representatives.', at: ago(36), by: 'm6' },
        description: 'Spinal physiotherapy and post-operative rehabilitation following disc surgery at Yashoda Hospital, Secunderabad.',
      },
      [
        { id: 'd1011-2', name: 'yashoda-discharge-bill.pdf', kind: 'request', at: ago(46), by: 'm19' },
        { id: 'd1011-h', name: 'campus-handover-warangal.jpg', kind: 'handover', img: '/images/handover-cheque-2.jpg', at: ago(36), by: 'm6' },
      ],
    ),
    kase(
      1010,
      'm18',
      14,
      {
        title: 'Motorized wheelchair & home ramp',
        category: 'other',
        beneficiary: 'Pranav',
        relation: 'Son',
        amount: 42_000,
        status: 'polling',
        polls: [c10p1, c10p2],
        description: 'My son requires a lightweight motorized wheelchair and entryway ramp after prolonged orthopaedic recovery so he can return to college.',
      },
      [
        { id: 'd1010-e', name: 'orthopaedic-certificate-nims.pdf', kind: 'evidence', at: ago(1), by: 'm18' },
      ],
    ),
    kase(
      1009,
      'm16',
      1,
      {
        title: "Daughter's wedding support",
        category: 'marriage',
        beneficiary: 'Sravya',
        relation: 'Daughter',
        amount: 50_000,
        status: 'submitted',
        description: 'Requesting PRTU welfare support toward my daughter Sravya’s wedding scheduled next month in Warangal.',
      },
      [
        { id: 'd1009-2', name: 'function-hall-booking.pdf', kind: 'request', at: ago(1), by: 'm16' },
      ],
    ),
    kase(
      1008,
      'm15',
      11,
      {
        title: 'Child emergency appendix surgery',
        category: 'medical',
        beneficiary: 'Charan',
        relation: 'Son',
        amount: 45_000,
        status: 'review',
        polls: [c8p],
        description: 'Emergency laparoscopic appendectomy for my 11-year-old son at Kamineni Hospital, Nalgonda.',
      },
    ),
    kase(
      1007,
      'm14',
      2,
      {
        title: 'Funeral & family bereavement relief',
        category: 'death',
        beneficiary: 'Late Ramaiah',
        relation: 'Spouse',
        amount: 75_000,
        status: 'polling',
        polls: [c7p],
        description: 'My husband passed away unexpectedly after a cardiac arrest. Requesting urgent welfare support for last rites and immediate family expenses.',
      },
      [
        { id: 'd1007-2', name: 'mandal-verification-letter.pdf', kind: 'request', at: ago(2), by: 'm14' },
      ],
    ),
    kase(
      1006,
      'm7',
      19,
      {
        title: 'Kidney stone laser surgery',
        category: 'medical',
        beneficiary: 'Sunitha Sharma',
        relation: 'Self',
        amount: 35_000,
        status: 'evidence',
        polls: [c6p],
        description: 'Laser lithotripsy surgery advised by the urologist at Siddipet; employee health card covers only partial room and procedure charges.',
      },
    ),
    kase(
      1005,
      'm13',
      15,
      {
        title: "Mother's cancer chemotherapy",
        category: 'medical',
        beneficiary: 'Kamala',
        relation: 'Mother',
        amount: 100_000,
        status: 'sanction',
        polls: [c5p],
        sanction: { president: 'm2' },
        description: 'Six chemotherapy cycles and supportive oncology medication at MNJ Cancer Hospital, Hyderabad; first three cycles are complete.',
      },
      [
        { id: 'd1005-2', name: 'mnj-oncology-schedule.pdf', kind: 'request', at: ago(15), by: 'm13' },
      ],
    ),
    kase(
      1004,
      'm12',
      23,
      {
        title: "Son's B.Tech tuition fees",
        category: 'education',
        beneficiary: 'Rahul',
        relation: 'Son',
        amount: 50_000,
        status: 'disbursement',
        polls: [c4p],
        sanction: { president: 'm2', secretary: 'm3' },
        description: 'Second-year Computer Science B.Tech tuition fee at JNTU Hyderabad due before semester exams; reimbursement scholarship is pending.',
      },
      [
        { id: 'd1004-2', name: 'jntuh-bonafide-letter.pdf', kind: 'request', at: ago(23), by: 'm12' },
      ],
    ),
    kase(
      1003,
      'm11',
      31,
      {
        title: 'House roof damaged in monsoon floods',
        category: 'calamity',
        beneficiary: 'Self',
        relation: 'Self',
        amount: 60_000,
        status: 'handover',
        polls: [c3p],
        sanction: { president: 'm2', secretary: 'm3' },
        payout: { mode: 'Bank transfer', ref: 'NEFT-SBIN-48213', at: ago(20), by: 'm4' },
        description: 'Heavy monsoon downpour collapsed part of our terracotta roof and damaged classroom books at home in Khammam; repairs are underway.',
      },
      [
        { id: 'd1003-img', name: 'khammam-roof-damage.jpg', kind: 'request', img: '/images/evidence-flood-roof.jpg', at: ago(31), by: 'm11' },
      ],
    ),
    kase(
      1002,
      'm10',
      51,
      {
        title: 'Two-wheeler accident — leg fracture',
        category: 'accident',
        beneficiary: 'Self',
        relation: 'Self',
        amount: 40_000,
        status: 'closed',
        closedAs: 'no_evidence',
        polls: [c2p],
        description: 'Tibia fracture after a road accident while commuting to ZPHS school.',
      },
    ),
    kase(
      1001,
      'm9',
      71,
      {
        title: 'Bypass heart surgery for father',
        category: 'medical',
        beneficiary: 'Narayana',
        relation: 'Father',
        amount: 80_000,
        status: 'closed',
        closedAs: 'completed',
        polls: [c1p],
        sanction: { president: 'm2', secretary: 'm3' },
        payout: { mode: 'Bank transfer', ref: 'NEFT-SBIN-40977', at: ago(58), by: 'm4' },
        handover: { note: 'Handed over at home with the district PRTU committee after discharge from NIMS.', at: ago(56), by: 'm5' },
        description: 'Coronary bypass surgery at NIMS Hospital, Hyderabad for my father.',
      },
      [
        { id: 'd1001-2', name: 'nims-discharge-summary.pdf', kind: 'request', at: ago(71), by: 'm9' },
        { id: 'd1001-h', name: 'district-handover-nims.jpg', kind: 'handover', img: '/images/handover-moment.jpg', at: ago(56), by: 'm5' },
      ],
    ),
  ];

  // Build authentic chronological audit history for every case
  for (const c of db.cases) {
    const created = (+now - Date.parse(c.createdAt)) / 864e5;
    c.history = [h(created, c.memberId, 'Case raised')];

    if (c.status === 'submitted') continue;

    if (c.closedAs === 'rejected') {
      c.history.push(
        h(
          created - 1,
          'm2',
          'Rejected: Home renovation is outside PRTU welfare fund guidelines (reserved for medical, bereavement, education, marriage, or calamity relief).',
        ),
      );
      continue;
    }

    const p0 = c.polls[0];
    c.history.push(
      h(created - 1, 'm2', 'Approved for poll by President'),
      h(created - 1, 'm2', `Poll round 1 opened for ${POLL_DAYS} days`),
    );

    if (p0.result) c.history.push(pollLog(p0));

    // Multi-round re-poll case (#1010)
    if (c.polls.length > 1) {
      const p1 = c.polls[1];
      c.history.push(
        h(7, 'm5', 'Supporting evidence requested: Please attach orthopaedic prescription and supplier quotation.'),
        h(1, c.memberId, 'Supporting evidence added (1 file): Attached NIMS orthopaedic certificate and mobility aid quote.'),
        h(0.8, c.memberId, `Poll round ${p1.round} opened for ${POLL_DAYS} days`),
      );
      if (p1.result) c.history.push(pollLog(p1));
    }

    const after = (Date.parse(p0.endsAt) - +now) / -864e5;
    if (c.status === 'evidence') {
      c.history.push(h(after - 1, 'm3', 'Supporting evidence requested: Please upload the urologist estimate and scan summary.'));
    }
    if (c.closedAs === 'no_evidence') {
      c.history.push(h(after - 2, 'm2', 'Closed — no evidence: Applicant did not upload hospital records within the review window.'));
    }
    if (c.sanction.president) c.history.push(h(after - 1, 'm2', 'Disbursement approved by President'));
    if (c.sanction.secretary) c.history.push(h(after - 1, 'm3', 'Disbursement approved by Secretary'));
    if (c.payout) {
      c.history.push(
        h((+now - Date.parse(c.payout.at)) / 864e5, 'm4', `${inr(c.amount)} disbursed via ${c.payout.mode} (ref ${c.payout.ref})`),
      );
      db.ledger.push({
        id: `x${c.no}`,
        at: c.payout.at,
        type: 'disbursement',
        amount: -c.amount,
        memberId: c.memberId,
        caseId: c.id,
        ref: c.payout.ref,
        note: `Case #${c.no} · ${c.title}`,
        by: 'm4',
      });
    }
    if (c.handover) {
      c.history.push(
        h((+now - Date.parse(c.handover.at)) / 864e5, c.handover.by, 'Money handed over and moments captured (1 file)'),
      );
    }
  }

  db.ledger.sort((a, b) => a.at.localeCompare(b.at));
  return db;
}
