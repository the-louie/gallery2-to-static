import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider, SkinProvider } from './contexts';
import { ErrorBoundary } from './components/ErrorBoundary';
import App from './App';
import './styles/themes.css';
import './styles/global.css';
import './styles/skins.css';
import './styles/modern.css'; // light/dark redesign, scoped to those two themes (Sprint 12 T-11)
import { legacyUrlToCleanPath } from './utils/legacyPathRedirect';
import { initErrorReporting } from './utils/errorReporting';

// Hash URLs and explicit index.html -> clean path URLs before the router reads the location (URL-01)
const legacyTarget = legacyUrlToCleanPath(window.location);
if (legacyTarget) window.history.replaceState(null, '', legacyTarget);

// Sentry, only when the build sets VITE_SENTRY_DSN (SENTRY-01); loads as its own chunk
void initErrorReporting().catch((err) => console.warn('Error reporting not started:', err));

ReactDOM.createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <ThemeProvider>
          <SkinProvider>
            <App />
          </SkinProvider>
        </ThemeProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>
);
