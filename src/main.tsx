import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@jaearly/site-ui/tokens.css';
import '@jaearly/site-ui/site-header.js';
import '@jaearly/site-ui/analytics.js';
import './styles.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
