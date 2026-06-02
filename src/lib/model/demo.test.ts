/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as demo from './demo';

test('SenseMap demo data', () => {
  const map = demo.buildStockSensemaps()[0];
  expect(map.name).toBe('Piper Street');
});
