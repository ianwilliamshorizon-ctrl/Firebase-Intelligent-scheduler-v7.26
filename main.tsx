import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { AppContextProvider } from './core/state/AppContext';
import { DataContextProvider } from './core/state/DataContext';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <DataContextProvider>
      <AppContextProvider>
        <App />
      </AppContextProvider>
    </DataContextProvider>
  </React.StrictMode>
);
