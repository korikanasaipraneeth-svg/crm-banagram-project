import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { DensityProvider } from './context/DensityContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import App from './App';
import './index.css';

// Global error resiliency for unhandled async promise rejections
window.addEventListener('unhandledrejection', (event) => {
  console.warn('[Global Unhandled Rejection Caught]:', event.reason);
});

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <DensityProvider>
              <ErrorBoundary
                fallbackTitle="TENANTHRX CRM Platform Error"
                fallbackMessage="An unexpected application error occurred. Click reload or return to the landing page."
              >
                <App />
              </ErrorBoundary>
            </DensityProvider>
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
);
