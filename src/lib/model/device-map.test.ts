/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as Coordinate from './coordinate';
import * as DeviceMap from './device-map';


describe('Map', () => {
  test('constructor', () => {
    const map = new DeviceMap.Map(
      'test constructor',
      new DeviceMap.DeviceDimensions(10, 20)
    );
    expect(map.name).toBe('test constructor');
    expect(map.pinColumns).toBe(10);
    expect(map.pinRows).toBe(20);
    expect(map.pins.length).toBe(10 * 20);
    for (const pin of map.pins) {
      expect(pin).toBe(false);
    }
  });

  test('drawLine', () => {
    const map = new DeviceMap.Map(
      'to-json',
      new DeviceMap.DeviceDimensions(24, 38)
    );
    map.drawLine(
      new Coordinate.Cartesian2DLine(
        new Coordinate.Cartesian2DPoint(0, 33),
        new Coordinate.Cartesian2DPoint(0, 11)
      ),
      true
    );
    const d = false;
    const u = true;
    expect(map.pins).toEqual([
      // label area
      d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      // map area
      d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      u, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
      d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d, d,
    ]);
  });

  test('toJson', () => {
    const map = new DeviceMap.Map(
      'to-json',
      new DeviceMap.DeviceDimensions(2, 4)
    );
    expect(map.toJson()).toEqual(
      `{"__type_name":"Model.DeviceMap.Map","id":"${map.id}","name":"to-json","createdAt":${map.createdAt.epochMilliseconds},"updatedAt":${map.updatedAt.epochMilliseconds},"pinColumns":2,"pinRows":4,"pins":[false,false,false,false,false,false,false,false]}`
    );
  });

  test('from', () => {
    const map = DeviceMap.Map.from(`{
      "__type_name": "Model.DeviceMap.Map",
      "id":"74b17967-f206-40b0-b660-4b3f6ae0899f",
      "name":"from",
      "createdAt":1780453867992,
      "updatedAt":1780453867992,
      "pinColumns":2,
      "pinRows":4,
      "pins":[false,false,false,false,false,false,false,false]
    }`);
    expect(map.pinColumns).toBe(2);
    expect(map.pinRows).toBe(4);
    expect(map.pins).toEqual([false, false, false, false, false, false, false, false]);
  });
});
