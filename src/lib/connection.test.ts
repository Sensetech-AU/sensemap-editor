/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as Connection from './connection';
import * as Coordinate from './model/coordinate';
import * as DeviceMap from './model/devicemap';

test('_toUnsigned', () => {
  expect(Connection._test.toUnsigned(0).toString(2)).toEqual('0');
  expect(Connection._test.toUnsigned(1).toString(2)).toEqual('1');
  expect(Connection._test.toUnsigned(2).toString(2)).toEqual('10');
  expect(() => Connection._test.toUnsigned(-1)).toThrow('negative');
});

describe('toPayload', () => {
  test('Empty Mini Prototype Map', () => {
    const map = new DeviceMap.Map(
      'test',
      DeviceMap.MiniDimensions.pinColumns,
      DeviceMap.MiniDimensions.pinRows,
    );
    expect(
      Connection._test.toPayload(map)
    ).toEqual(
      new Uint8Array(7)
    );
  });

  test('Mini Prototype Map, all top pins', () => {
    const map = new DeviceMap.Map(
      'test',
      DeviceMap.MiniDimensions.pinColumns,
      DeviceMap.MiniDimensions.pinRows,
    );
    map.drawLine(
      Coordinate.Cartesian2DLine.fromArray([
        [0, 0], [DeviceMap.MiniDimensions.pinColumns - 1, 0]
      ]),
      true
    );

    expect(
      Connection._test.toPayload(map)
    ).toEqual(
      new Uint8Array([
        0x1F,
        0x00,
        0x00,
        0x00,
        0x00,
        0x00,
        0x00
      ])
    );
  });

  test('Mini Prototype Map, all left pins', () => {
    const map = new DeviceMap.Map(
      'test',
      DeviceMap.MiniDimensions.pinColumns,
      DeviceMap.MiniDimensions.pinRows,
    );
    map.drawLine(
      Coordinate.Cartesian2DLine.fromArray([
        [0, 0], [0, DeviceMap.MiniDimensions.pinRows - 1]
      ]),
      true
    );

    expect(
      Connection._test.toPayload(map)
    ).toEqual(
      new Uint8Array([
        0x01,
        0x01,
        0x01,
        0x01,
        0x01,
        0x01,
        0x01
      ])
    );
  });

  test('Mini Prototype Map, all right pins', () => {
    const map = new DeviceMap.Map(
      'test',
      DeviceMap.MiniDimensions.pinColumns,
      DeviceMap.MiniDimensions.pinRows,
    );
    map.drawLine(
      Coordinate.Cartesian2DLine.fromArray([
        [
          DeviceMap.MiniDimensions.pinColumns - 1,
          0
        ],
        [
          DeviceMap.MiniDimensions.pinColumns - 1,
          DeviceMap.MiniDimensions.pinRows - 1
        ]
      ]),
      true
    );

    expect(
      Connection._test.toPayload(map)
    ).toEqual(
      new Uint8Array([
        0x10,
        0x10,
        0x10,
        0x10,
        0x10,
        0x10,
        0x10,
      ])
    );
  });
});

describe('CheckSum', () => {
  test('2026-06-22 Spec 4.2 Example', () => {
    const check = new Connection._test.CheckSum();
    check.acc(0x01);
    check.acc(0x01);
    check.acc(0x10);
    expect(check.value).toEqual(0x10);
  });
  test('2026-06-22 Spec 4.3 Example', () => {
    const check = new Connection._test.CheckSum();
    check.acc(0x02);
    check.acc(0x02);
    check.acc(0x10);
    check.acc(0x01);
    expect(check.value).toEqual(0x11);
  });
  test('2026-06-22 Spec 4.4 Example', () => {
    const check = new Connection._test.CheckSum();
    check.acc(0x11);
    check.acc(0x00);
    expect(check.value).toEqual(0x11);
  });
});
