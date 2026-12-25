import ErrorBoundary from './components/ErrorBoundary.jsx';
import OfflineNotice from './components/OfflineNotice.jsx';
import Router from './router.jsx';
import './index.css';
import './rx-ui.css';

export default function App() {
  return (
    <ErrorBoundary>
      <OfflineNotice />
      <Router />
    </ErrorBoundary>
  );
}
