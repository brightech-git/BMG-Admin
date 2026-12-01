import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
// import { GoogleOAuthProvider } from '@react-oauth/google';
import 'bootstrap/dist/css/bootstrap.min.css';
// Theme bridge for older screens; must load after Bootstrap.
import './theme/legacy-bridge.css';

// Mount the React app to the root div in HTML
const root = ReactDOM.createRoot(document.getElementById('root'));

root.render(
  <React.StrictMode>
    <App /> {/* Main application component */}
  </React.StrictMode>
);

