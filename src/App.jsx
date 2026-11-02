import { StoreProvider } from './store.jsx';
import Router from './router.jsx';
import './index.css';

export default function App() {
  return <StoreProvider><Router /></StoreProvider>;
}
