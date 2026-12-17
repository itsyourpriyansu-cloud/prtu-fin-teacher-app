import {StrictMode, useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {Theme} from '@astryxdesign/core/theme';
import {ToastViewport} from '@astryxdesign/core/Toast';
import {themes, defaultThemeSlug} from './astryx-themes';
import {App} from './App';
import {useStore} from './store';
import type {TextScale} from './types';

const MOBILE_ROOT_PCT: Record<TextScale, string> = {
  standard: '100%',
  large: '112.5%',
  xlarge: '122%',
};

function Root() {
  const {themeMode, textScale} = useStore();
  const isPhone = useMediaQuery('(max-width: 767px)', false);

  // Mobile-only Dynamic Type: scales all rem-based Astryx typography & controls on phones (<768px) while leaving desktop untouched.
  useEffect(() => {
    document.documentElement.style.fontSize = isPhone ? MOBILE_ROOT_PCT[textScale] : '';
    return () => {
      document.documentElement.style.fontSize = '';
    };
  }, [isPhone, textScale]);

  return (
    <Theme theme={themes[defaultThemeSlug]} mode={themeMode}>
      {/* C29: bottom above tab bar on phones (max 1); top-right clearing nav bar on desktop */}
      <ToastViewport
        position={isPhone ? 'bottomEnd' : 'topEnd'}
        maxVisible={isPhone ? 1 : 3}
        inset={isPhone ? {bottom: 84} : {top: 64}}
      >
        <App />
      </ToastViewport>
    </Theme>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
