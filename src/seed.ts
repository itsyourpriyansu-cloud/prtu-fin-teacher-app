import { DEFAULT_SETTINGS } from './demoConfig';
import { addMonths, hash, isActive, monthOf, monthStart, reduce } from './domain';
import type { Action, Category, DB, LedgerEntry, Member, Role } from './types';

const DAY = 86_400_000;
const HOUR = 3_600_000;
const OPENING = 1_250_000;
/** Subscription count that lands the demo corpus on ₹11,74,700 (12,50,000 + subs − 2,50,000 paid out). */
const TARGET_SUBS = 1747;

export const DOCS = {
  handover: '/images/docs/handover-proof.jpg',
  hospital: '/images/docs/hospital-estimate.svg',
  education: '/images/docs/education-fee-receipt.svg',
  accident: '/images/docs/accident-discharge.svg',
};

interface Spec {
  name: string;
  district: string;
  school: string;
  role?: Role;
  back: number; // months since joining
}

const DEMO: Spec[] = [
  { name: 'Ravi Kumar', district: 'Hyderabad', school: 'ZPHS Amberpet', role: 'Admin', back: 35 },
  { name: 'Srinivas Rao', district: 'Hanamkonda', school: 'ZPHS Kazipet', role: 'President', back: 35 },
  { name: 'Lakshmi Devi', district: 'Karimnagar', school: 'ZPHS Jammikunta', role: 'Secretary', back: 33 },
  { name: 'Venkatesh Goud', district: 'Nalgonda', school: 'ZPHS Miryalaguda', role: 'Treasurer', back: 31 },
  { name: 'Anitha Reddy', district: 'Khammam', school: 'ZPHS Sathupalli', role: 'Committee', back: 28 },
  { name: 'Prakash Naidu', district: 'Warangal', school: 'ZPHS Hanamkonda', role: 'Committee', back: 30 },
  { name: 'Sunitha Sharma', district: 'Siddipet', school: 'ZPHS Gajwel', back: 24 },
  { name: 'Arjun Varma', district: 'Suryapet', school: 'MPPS Kodad', back: 5 },
];

// Featured case applicants first (always long-standing active members).
const FEATURED: Spec[] = [
  { name: 'M. Kavitha', district: 'Siddipet', school: 'ZPHS Gajwel', back: 34 },
  { name: 'K. Padma', district: 'Siddipet', school: 'MPPS Siddipet', back: 34 },
  { name: 'K. Ramesh', district: 'Nalgonda', school: 'ZPHS Devarakonda', back: 34 },
  { name: 'Ramesh Babu', district: 'Khammam', school: 'ZPHS Madhira', back: 34 },
  { name: 'B. Suresh', district: 'Medak', school: 'ZPHS Narsapur', back: 34 },
  { name: 'B. Venkataiah', district: 'Mahabubnagar', school: 'ZPHS Jadcherla', back: 35 },
  { name: 'B. Srinivas', district: 'Khammam', school: 'ZPHS Wyra', back: 35 },
  { name: 'P. Naveen', district: 'Nizamabad', school: 'ZPHS Armoor', back: 35 },
  { name: 'G. Swapna', district: 'Jagtial', school: 'ZPHS Korutla', back: 35 },
  { name: 'T. Mallesh', district: 'Mancherial', school: 'ZPHS Bellampalli', back: 34 },
  { name: 'D. Sujatha', district: 'Rangareddy', school: 'ZPHS Shadnagar', back: 34 },
];

const FIRST = ['Ch. Raju', 'V. Madhavi', 'S. Anjaiah', 'N. Rekha', 'A. Narsimha', 'R. Jyothi', 'M. Yadagiri', 'K. Saritha', 'J. Raghavendra', 'P. Latha', 'E. Bhaskar', 'L. Usha', 'G. Mahesh', 'B. Shobha', 'Y. Krishna', 'T. Radha', 'D. Satyanarayana', 'S. Meena', 'K. Venu', 'M. Sravani', 'A. Ramulu', 'N. Divya', 'P. Shankar', 'R. Kalyani', 'V. Ravinder', 'Ch. Bhavani', 'K. Sailaja', 'B. Narender', 'G. Revathi', 'S. Kiran', 'J. Geetha', 'M. Prasad', 'T. Vanitha', 'A. Srikanth', 'L. Swathi', 'K. Ashok', 'P. Sneha', 'R. Hanumanth', 'D. Padmaja', 'N. Ramesh', 'E. Priya'];
const DISTRICTS = ['Adilabad', 'Bhadradri Kothagudem', 'Jangaon', 'Jayashankar Bhupalpally', 'Jogulamba Gadwal', 'Kamareddy', 'Kumuram Bheem Asifabad', 'Mahabubabad', 'Medchal–Malkajgiri', 'Mulugu', 'Nagarkurnool', 'Narayanpet', 'Nirmal', 'Peddapalli', 'Rajanna Sircilla', 'Sangareddy', 'Vikarabad', 'Wanaparthy', 'Yadadri Bhuvanagiri', 'Medak', 'Nizamabad'];
const TOWNS = ['Kodangal', 'Bodhan', 'Huzurabad', 'Bhongir', 'Narayankhed', 'Zaheerabad', 'Kollapur', 'Achampet', 'Tandur', 'Mulug', 'Utnoor', 'Bhainsa', 'Manthani', 'Sircilla', 'Alair'];

/** Deterministic 60-teacher demo fund anchored to `now`. */
export function seed(now: number = Date.now()): DB {
  const cur = monthOf(now);
  const specs: Spec[] = [...DEMO, ...FEATURED];
  for (let i = 0; specs.length < 60; i++) {
    const h = hash(FIRST[i]);
    specs.push({ name: FIRST[i], district: DISTRICTS[h % DISTRICTS.length], school: `ZPHS ${TOWNS[h % TOWNS.length]}`, back: 13 + (h % 23) });
  }
  // Generated members 49–54 are recent joiners, 55–59 have a missed month: 11 inactive + Arjun = 12.
  const recent = (i: number) => i >= 49 && i <= 54;
  const gap = (i: number) => i >= 55;
  specs.forEach((s, i) => {
    if (recent(i)) s.back = 2 + (hash(s.name) % 9);
    if (gap(i)) s.back = 20 + (hash(s.name) % 11);
  });
  const paysCurrent = (i: number) => (i >= 0 && i <= 5) || (i >= 8 && i < 44); // 6 officials + 36 teachers = 42 this month
  const missedBack = (i: number) => (gap(i) ? 2 + (hash(specs[i].name) % 3) : -1);
  const countFor = (i: number) => specs[i].back + (paysCurrent(i) ? 1 : 0) - (missedBack(i) > 0 ? 1 : 0);

  // Tune joining months of regular active teachers until the corpus lands on the demo figure.
  const tunable = specs.map((_, i) => i).filter((i) => i >= 19 && i < 49);
  let total = specs.reduce((s, _, i) => s + countFor(i), 0);
  for (let k = 0; total !== TARGET_SUBS && k < 5000; k++) {
    const i = tunable[k % tunable.length];
    if (total < TARGET_SUBS && specs[i].back < 35) (specs[i].back++, total++);
    else if (total > TARGET_SUBS && specs[i].back > 13) (specs[i].back--, total--);
  }

  const members: Member[] = specs.map((s, i) => ({
    id: `M${String(i + 1).padStart(3, '0')}`,
    name: s.name,
    mobile: i < 8 ? `984800000${i + 1}` : `9${String(700000000 + hash(s.name) % 299999999).padStart(9, '0')}`,
    school: s.school,
    district: s.district,
    role: s.role ?? 'Member',
    joiningMonth: addMonths(cur, -s.back),
  }));

  const ledger: LedgerEntry[] = [
    { id: 'LED-0001', timestamp: monthStart(addMonths(cur, -36)) + 10 * HOUR, type: 'opening', amount: OPENING, mode: 'Bank Transfer', reference: 'PRTU-CORPUS-OPEN', note: 'PRTU District Fund · Verified', recordedBy: 'M001' },
  ];
  const selfModes = ['UPI (GPay / PhonePe)', 'NetBanking / IMPS', 'Bank Transfer'];
  const subs: LedgerEntry[] = [];
  members.forEach((m, i) => {
    const last = paysCurrent(i) ? cur : addMonths(cur, -1);
    for (let mo = m.joiningMonth; mo <= last; mo = addMonths(mo, 1)) {
      if (missedBack(i) > 0 && mo === addMonths(cur, -missedBack(i))) continue;
      const h = hash(`${m.id}:${mo}`);
      const start = monthStart(mo);
      const end = Math.min(monthStart(addMonths(mo, 1)), now - HOUR);
      const official = h % 7 === 0;
      subs.push({
        id: '',
        timestamp: Math.floor(start + ((h % 997) / 997) * Math.max(end - start, HOUR)),
        type: 'subscription',
        amount: DEFAULT_SETTINGS.monthlyFee,
        memberId: m.id,
        monthPaid: mo,
        mode: official ? 'Cash · Receipt' : selfModes[h % 3],
        reference: official ? `RCPT-${m.district.slice(0, 4).toUpperCase()}-${String(h % 9000 + 1000)}` : `UTR${String(h).slice(0, 10)}`,
        recordedBy: official ? 'M004' : m.id,
      });
    }
  });
  subs.sort((a, b) => a.timestamp - b.timestamp).forEach((e, i) => (e.id = `LED-${String(i + 2).padStart(4, '0')}`));

  let db: DB = { settings: { ...DEFAULT_SETTINGS }, members, ledger: [...ledger, ...subs], cases: [], seq: subs.length + 1 };

  /* ── Case lifecycle replayed through the real reducer ── */
  const ago = (ms: number) => now - ms;
  const act = (actor: string, a: Action, at: number) => (db = reduce(db, actor, a, at));
  const caseId = (n: number) => `C${n}`;
  const status = (n: number) => db.cases.find((c) => c.id === caseId(n))!.status;
  const byName = (name: string) => members.find((m) => m.name === name)!.id;

  const raise = (name: string, at: number, c: { category: Category; title: string; beneficiary: string; relation: string; amount: number; description: string; docs?: [string, string][] }) =>
    act(byName(name), { type: 'createCase', ...c, documents: (c.docs ?? []).map(([n, u]) => ({ name: n, dataUrl: u })) }, at);
  const approve = (n: number, at: number, by = 'M002', note?: string) => act(by, { type: 'approve', caseId: caseId(n), expectedStatus: 'awaiting_approval', note }, at);
  const votes = (n: number, yes: number, no: number, na: number, at: number, exclude: string[] = []) => {
    const applicant = db.cases.find((c) => c.id === caseId(n))!.applicantId;
    const pool = members.filter((m) => m.id !== applicant && !exclude.includes(m.id) && isActive(db, m.id, at));
    const plan = [...Array(yes).fill('yes'), ...Array(no).fill('no'), ...Array(na).fill('na')] as ('yes' | 'no' | 'na')[];
    plan.slice(0, pool.length).forEach((choice, i) => act(pool[i].id, { type: 'vote', caseId: caseId(n), expectedStatus: 'voting', choice }, at + i * 60_000));
  };
  const close = (n: number, at: number, by = 'M003') => act(by, { type: 'closePoll', caseId: caseId(n), expectedStatus: 'voting' }, at);
  const sanction = (n: number, at: number) => {
    act('M002', { type: 'sanction', caseId: caseId(n), expectedStatus: 'sanction' }, at);
    act('M003', { type: 'sanction', caseId: caseId(n), expectedStatus: 'sanction' }, at + 2 * HOUR);
  };
  const disburse = (n: number, at: number, mode: string, ref: string) => act('M004', { type: 'disburse', caseId: caseId(n), expectedStatus: 'disbursement', mode, reference: ref }, at);
  const handover = (n: number, at: number, by: string, notes: string) =>
    act(by, { type: 'handover', caseId: caseId(n), expectedStatus: 'handover', notes, photos: [{ name: 'Handover_Proof.jpg', dataUrl: DOCS.handover }] }, at);
  const complete = (n: number, t: number, ref: string, notes: string, committee = 'M005') => {
    approve(n, t + 2 * HOUR);
    votes(n, 32, 5, 3, t + 4 * HOUR);
    close(n, t + 2 * DAY);
    sanction(n, t + 3 * DAY);
    disburse(n, t + 4 * DAY, 'Bank Transfer', ref);
    handover(n, t + 6 * DAY, committee, notes);
  };

  let t = ago(320 * DAY);
  raise('P. Naveen', t, { category: 'Medical', title: 'Knee Surgery Support', beneficiary: 'P. Naveen', relation: 'Self', amount: 40000, description: 'Knee replacement surgery at Gandhi Hospital after a fall at school.', docs: [['Hospital_Estimate.svg', DOCS.hospital]] });
  complete(1001, t, 'NEFT5523104471', 'Cheque handed over at Nizamabad DEO office with committee present.');

  t = ago(260 * DAY);
  raise('G. Swapna', t, { category: 'Death / Funeral', title: 'Funeral Support', beneficiary: 'G. Ramaiah', relation: 'Father', amount: 50000, description: 'Sudden passing of father; support for funeral and family expenses.' });
  complete(1002, t, 'NEFT6119023385', 'Amount delivered to the family at Korutla in presence of district members.', 'M006');

  t = ago(200 * DAY);
  raise('B. Venkataiah', t, { category: 'Other', title: 'Family Support', beneficiary: 'B. Lakshmamma', relation: 'Mother', amount: 60000, description: 'Long-term care support for mother after a paralytic stroke.' });
  complete(1003, t, 'IMPS7720456613', 'Handed over at Jadcherla school with headmaster and committee present.');

  t = ago(120 * DAY);
  raise('B. Srinivas', t, { category: 'Education', title: 'Higher Education Aid', beneficiary: 'B. Akhil', relation: 'Son', amount: 55000, description: 'Engineering first-year fee after merit admission at JNTU Hyderabad.', docs: [['Fee_Receipt.svg', DOCS.education]] });
  complete(1004, t, 'NEFT8834120956', 'Cheque handed over at Wyra with Khammam district PRTU committee members.');

  t = ago(40 * DAY);
  raise('Ramesh Babu', t, { category: 'Medical', title: 'Heart Surgery', beneficiary: 'Ramesh Babu', relation: 'Self', amount: 45000, description: 'Coronary bypass surgery at NIMS Hyderabad with post-operative care.', docs: [['NIMS_Estimate.svg', DOCS.hospital]] });
  approve(1005, t + 2 * HOUR, 'M002', 'Verified hospital estimate.');
  votes(1005, 34, 4, 2, t + 5 * HOUR);
  act('M001', { type: 'expirePolls' }, t + 2 * HOUR + 3 * DAY + 1);
  sanction(1005, t + 4 * DAY);
  disburse(1005, ago(3 * DAY), 'Bank Transfer', 'NEFT6341908274');

  t = ago(12 * DAY);
  raise('K. Ramesh', t, { category: 'Accident', title: 'Accident Support', beneficiary: 'K. Ramesh', relation: 'Self', amount: 30000, description: 'Two-wheeler accident on the way to school; fracture surgery and recovery.', docs: [['Discharge_Summary.svg', DOCS.accident]] });
  approve(1006, t + 3 * HOUR);
  votes(1006, 29, 6, 4, t + 6 * HOUR);
  act('M001', { type: 'expirePolls' }, t + 3 * HOUR + 3 * DAY + 1);
  act('M002', { type: 'sanction', caseId: caseId(1006), expectedStatus: 'sanction' }, ago(2 * DAY));

  t = ago(4 * DAY + 6 * HOUR);
  raise('M. Kavitha', t, { category: 'Medical', title: 'Medical Aid', beneficiary: 'M. Kavitha', relation: 'Self', amount: 45000, description: 'Emergency knee ligament surgery and post-op physio recovery.' });
  approve(1007, t + 2 * HOUR, 'M002', 'Verified hospital admission details.');
  votes(1007, 8, 12, 4, t + 3 * HOUR, ['M007', 'M001']);
  close(1007, ago(2 * DAY + 8 * HOUR), 'M003');
  act('M005', { type: 'requestEvidence', caseId: caseId(1007), expectedStatus: 'review', message: 'Please upload the hospital estimate and admission slip so members can vote again.' }, ago(2 * DAY + 4 * HOUR));
  // Poll #2 opened so that 1d 14h remain now.
  act(byName('M. Kavitha'), { type: 'submitEvidence', caseId: caseId(1007), expectedStatus: 'evidence', note: 'Hospital estimate and admission slip from Gandhi Hospital attached.', documents: [{ name: 'Hospital_Estimate.svg', dataUrl: DOCS.hospital }, { name: 'Admission_Slip.svg', dataUrl: DOCS.accident }] }, now - 3 * DAY + (DAY + 14 * HOUR));
  votes(1007, 30, 5, 3, now - 30 * HOUR, ['M007', 'M001']);

  t = ago(2 * DAY);
  raise('B. Suresh', t, { category: 'Natural calamity', title: 'Flood Relief', beneficiary: 'B. Suresh', relation: 'Self', amount: 35000, description: 'House damaged in the Narsapur floods; roof and wall repair needed.' });
  approve(1008, t + HOUR, 'M003');
  votes(1008, 9, 14, 3, t + 2 * HOUR, ['M007']);
  close(1008, ago(DAY), 'M002');

  raise('K. Padma', ago(30 * HOUR), { category: 'Education', title: 'Education Aid', beneficiary: 'K. Sravya', relation: 'Daughter', amount: 25000, description: 'School fee and hostel charges for daughter entering intermediate.', docs: [['School_Fee_Invoice.svg', DOCS.education], ['Admission_Letter.svg', DOCS.education]] });

  raise('Prakash Naidu', ago(28 * HOUR), { category: 'Marriage', title: "Daughter's Marriage", beneficiary: 'P. Keerthi', relation: 'Daughter', amount: 20000, description: 'Support for daughter’s marriage expenses at Warangal.' });
  approve(1010, ago(27 * HOUR));
  votes(1010, 6, 9, 2, ago(26 * HOUR), ['M007']);
  close(1010, ago(20 * HOUR), 'M003');
  act('M005', { type: 'requestEvidence', caseId: caseId(1010), expectedStatus: 'review', message: 'Please upload the wedding invitation and venue booking receipt so members can review in Poll #2.' }, ago(18 * HOUR));

  raise('D. Sujatha', ago(26 * HOUR), { category: 'Death / Funeral', title: 'Funeral Support', beneficiary: 'D. Venkat Reddy', relation: 'Spouse', amount: 30000, description: 'Sudden loss of spouse; funeral and immediate household support.' });
  approve(1011, ago(25 * HOUR), 'M003');
  votes(1011, 24, 3, 2, ago(24 * HOUR), ['M007']);
  close(1011, ago(22 * HOUR), 'M002');
  act('M002', { type: 'sanction', caseId: caseId(1011), expectedStatus: 'sanction' }, ago(20 * HOUR));
  act('M003', { type: 'sanction', caseId: caseId(1011), expectedStatus: 'sanction' }, ago(19 * HOUR));

  raise('T. Mallesh', ago(10 * HOUR), { category: 'Other', title: 'House Repair Loan', beneficiary: 'T. Mallesh', relation: 'Self', amount: 80000, description: 'Request for funds to renovate the family house before the festival.' });
  act('M003', { type: 'reject', caseId: caseId(1012), expectedStatus: 'awaiting_approval', reason: 'Home renovation is outside the welfare categories covered by the fund.' }, ago(8 * HOUR));

  if (status(1007) !== 'voting' || status(1005) !== 'handover' || status(1011) !== 'disbursement') throw new Error('Seed lifecycle drifted');
  db.ledger.sort((a, b) => a.timestamp - b.timestamp);
  return db;
}
