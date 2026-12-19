import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Modals } from './dialogs/Modals';
import { tasksFor } from './domain';
import { Splash, SignIn } from './screens/Auth';
import { CaseDetail } from './screens/CaseDetail';
import { Cases, RaiseCase } from './screens/Cases';
import { Home, OrbSheet } from './screens/Home';
import { Ledger } from './screens/Ledger';
import { FundSettingsScreen, Management } from './screens/Management';
import { MemberDetail, Members } from './screens/Members';
import { Notifications } from './screens/Notifications';
import { Profile, Settings } from './screens/Profile';
import { AllSheets } from './sheets/Sheets';
import { useRoute, useStore } from './store';
import { Dock, ToastStack } from './ui';

function screenFor(path: string, query: URLSearchParams): { el: React.ReactNode; tab?: string; root?: boolean } {
  const [, a, b] = path.split('/');
  if (!a) return { el: <Home />, tab: 'home', root: true };
  if (a === 'notifications') return { el: <Notifications /> };
  if (a === 'cases' && b === 'new') return { el: <RaiseCase /> };
  if (a === 'cases' && b) return { el: <CaseDetail id={b} /> };
  if (a === 'cases') return { el: <Cases query={query} />, tab: 'cases', root: true };
  if (a === 'ledger') return { el: <Ledger query={query} />, tab: 'ledger', root: true };
  if (a === 'members' && b) return { el: <MemberDetail id={b} /> };
  if (a === 'members') return { el: <Members query={query} />, tab: 'me' };
  if (a === 'me' && b === 'settings') return { el: <Settings /> };
  if (a === 'me') return { el: <Profile />, tab: 'me', root: true };
  if (a === 'management' && b === 'settings') return { el: <FundSettingsScreen /> };
  if (a === 'management') return { el: <Management query={query} />, tab: 'me' };
  return { el: <Home />, tab: 'home', root: true };
}

export function App() {
  const { me, db, now } = useStore();
  const route = useRoute();
  const [booting, setBooting] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setBooting(false), 1100);
    return () => clearTimeout(t);
  }, []);

  const [path, qs = ''] = route.split('?');
  const query = new URLSearchParams(qs);
  const { el, tab, root } = screenFor(path, query);
  const badge = me ? tasksFor(db, me.id, now).some((t) => t.kind !== 'dues') : false;

  useEffect(() => {
    document.title = me ? 'PRTU Welfare' : 'PRTU Welfare · Sign in';
  }, [me]);

  const key = booting ? 'splash' : me ? path : 'auth';

  return (
    <main className="frame">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={key}
          initial={root ? { opacity: 0, y: 6 } : { opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          exit={root ? { opacity: 0, y: -4 } : { opacity: 0, x: -12 }}
          transition={root ? { duration: 0.18, ease: [0.2, 0.8, 0.2, 1] } : { duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
          style={{ position: 'absolute', inset: 0 }}
        >
          {booting ? <Splash /> : me ? el : <SignIn />}
        </motion.div>
      </AnimatePresence>
      {!booting && me && tab && <Dock tab={tab} badge={badge} />}
      {me && (
        <>
          <OrbSheet />
          <AllSheets />
        </>
      )}
      <Modals />
      <ToastStack />
    </main>
  );
}
