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
      {/* inset clears the top navigation bar so toasts never cover the notification bell or avatar */}
      <ToastViewport position="topEnd" maxVisible={isPhone ? 2 : 3} inset={{top: 64}}>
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
