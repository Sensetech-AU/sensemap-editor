/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as model from './devicemap';


test('DeviceMap constructor', () => {
  const map = new model.DeviceMap('test device-map', 10, 20);
  expect(map.name).toBe('test device-map');
  expect(map.pinColumns).toBe(10);
  expect(map.pinRows).toBe(20);
  expect(map.pins.length).toBe(10 * 20);
  for (const pin of map.pins) {
    expect(pin).toBe(false);
  }
});
