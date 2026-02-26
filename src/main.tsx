import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { setupAllentireBridge } from './services/allentire_bridge';

// Setup Allentire bridge for compatibility with its components
setupAllentireBridge();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
