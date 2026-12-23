import React from 'react'
import './utils/perfLog.js';
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { initTheme } from './services/themeService.js';
import './theme-dark.css';
import { initCrashLogger } from './utils/crashLogger';
initCrashLogger();
initTheme();
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
