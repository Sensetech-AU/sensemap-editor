/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

// load up front so all app code has access to it
import './polyfills'

import React from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './App';

const container = document.getElementById('root');
const root = createRoot(container!);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
