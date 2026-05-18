/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import { Temporal } from 'temporal-polyfill-lite';
import * as uuid from 'uuid';

import * as model from './model';

test('Entity constructor', () => {
  const entity = new model.Entity('test-ctor');
  expect(uuid.validate(entity.id)).toBe(true);
  expect(entity.name).toBe('test-ctor');
  expect(entity.createdAt).toEqual(entity.updatedAt);
  // check the timestamps are today at least
  expect(
    entity.createdAt.toZonedDateTimeISO('UTC').toPlainDate()
  ).toEqual(
    Temporal.Now.plainDateISO('UTC')
  );
});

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
