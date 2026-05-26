/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import { render } from '@testing-library/react';
import { App } from './App';

import "fake-indexeddb/auto";

test('renders without crashing', () => {
  const { baseElement } = render(<App />);
  expect(baseElement).toBeDefined();
});
