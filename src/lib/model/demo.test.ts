/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import { logger } from '../logging';
import * as demo from './demo';

describe('Piper Street', () => {
  const map = demo.buildStockSensemaps()[0];

  test('SenseMap demo data', () => {
    expect(map.name).toBe('Piper Street');
  });

  test('All rooms return valid points', () => {
    for (const level of map.levels) {
      for (const room of level.rooms) {
        expect(room.points().length).toBe(room.segments.size + 1);
      }
    }
  });
});
