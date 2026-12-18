import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { LandingView } from './components/LandingView';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LandingView />
  </StrictMode>
);
