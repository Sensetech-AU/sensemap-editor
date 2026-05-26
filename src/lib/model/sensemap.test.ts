/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as model from './sensemap';


test('SenseMap constructor', () => {
  const map = new model.SenseMap('test sense-map');
  expect(map.name).toBe('test sense-map');
});
