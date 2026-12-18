import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { StoreView } from './components/StoreView';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreView />
  </StrictMode>
);
