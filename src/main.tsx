import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import {Theme} from '@astryxdesign/core/theme';
import {ToastViewport} from '@astryxdesign/core/Toast';
import {themes, defaultThemeSlug} from './astryx-themes';
import {App} from './App';
import {useStore} from './store';

function Root() {
  const {themeMode} = useStore();
  return (
    <Theme theme={themes[defaultThemeSlug]} mode={themeMode}>
      {/* inset clears the top navigation bar so toasts never cover the notification bell or avatar */}
      <ToastViewport position="topEnd" maxVisible={3} inset={{top: 64}}>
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
