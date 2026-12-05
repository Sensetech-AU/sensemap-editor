/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import { Cartesian2DPoint } from './coordinate';
import * as demo from './demo';

describe('Piper Street', () => {
  const map = demo.buildStockSensemaps()[0];

  test('SenseMap demo data', () => {
    expect(map.name).toBe('Piper Street');
  });

  test('Map and level bound\'s origins should be similar', () => {
    expect(
      map.bounds.origin
    ).toEqual(
      new Cartesian2DPoint(0, 0)
    );
    expect(
      map.levels[0].bounds.origin
    ).toEqual(
      new Cartesian2DPoint(0, 2)
    );
    expect(
      map.levels[1].bounds.origin
    ).toEqual(
      new Cartesian2DPoint(7, 0)
    );
  });

  test('All rooms return valid points', () => {
    for (const level of map.levels) {
      for (const room of level.rooms) {
        expect(room.points().length).toBe(room.segments.size + 1);
      }
    }
  });

  test('Features exist', () => {
    const kitchen = map.levels[0].rooms.find(r => r.name == 'Kitchen');
    expect(kitchen).toBeDefined();

    const counter = kitchen !== undefined
      ? [...kitchen.features].find(f => f.name == 'Kitchen Counter')
      : undefined;
    expect(counter).toBeDefined();
  });

});
