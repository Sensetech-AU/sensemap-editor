/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import { IDBFactory } from 'fake-indexeddb';

import * as Coordinate from './coordinate';
import * as Demo from './demo';
import * as SenseMap from './sensemap';
import * as Storage from '../storage';


describe('Map', () => {
  test('constructor', () => {
    const map = new SenseMap.Map(
      'test sense-map',
      new SenseMap.Level('test level')
    );
    expect(map.name).toBe('test sense-map');
  });

  test('persistence', async () => {
    const map = Demo.buildStockSensemaps()[0];

    const store = new Storage.IndexDbStore<SenseMap.Map>(SenseMap.Map);
    await store.initialise(new IDBFactory());
    await store.create(map);
    await store.load(map.id);
  });
});


describe('Level', () => {
  test('minimumDistanceBetween', async () => {
    const map = Demo.buildStockSensemaps()[0];
    const level = map.levels[0];

    const living = getRoomByName(level, 'Living');
    const kitchen = getRoomByName(level, 'Kitchen');
    const laundry = getRoomByName(level, 'Laundry');

    expect(level.minimumDistanceBetween(living, living)).toBe(0);
    expect(level.minimumDistanceBetween(living, kitchen)).toBe(1);
    expect(level.minimumDistanceBetween(living, laundry)).toBe(2);

    expect(level.minimumDistanceBetween(kitchen, kitchen)).toBe(0);
    expect(level.minimumDistanceBetween(kitchen, living)).toBe(1);
    expect(level.minimumDistanceBetween(kitchen, laundry)).toBe(1);

    expect(level.minimumDistanceBetween(laundry, laundry)).toBe(0);
    expect(level.minimumDistanceBetween(laundry, kitchen)).toBe(1);
    expect(level.minimumDistanceBetween(laundry, living)).toBe(2);
  });

  test('updatePrimaryEntrance', async () => {
    const map = Demo.buildStockSensemaps()[0];
    const level = map.levels[0];

    const living = getRoomByName(level, 'Living');
    const kitchen = getRoomByName(level, 'Kitchen');
    const laundry = getRoomByName(level, 'Laundry');

    const front = getExternalPassage(living);
    const back = getExternalPassage(laundry);

    expect(level.rooms).toEqual([living, kitchen, laundry]);

    level.updatePrimaryEntrance(back);
    expect(level.rooms).toEqual([laundry, kitchen, living]);

    level.updatePrimaryEntrance(front);
    expect(level.rooms).toEqual([living, kitchen, laundry]);
  });
});


describe('Room', () => {
  test('points', async () => {
    const map = Demo.buildStockSensemaps()[0];
    const living = map.levels[0].primaryRoom;;
    expect(
      living.points()
    ).toEqual([
      new Coordinate.Cartesian2DPoint (1443, -2457),
      new Coordinate.Cartesian2DPoint (1443, -3198),
      new Coordinate.Cartesian2DPoint (1768, -3198),
      new Coordinate.Cartesian2DPoint (1768, -3264),
      new Coordinate.Cartesian2DPoint (1942, -3264),
      new Coordinate.Cartesian2DPoint (2233, -3264),
      new Coordinate.Cartesian2DPoint (2233, -2615),
      new Coordinate.Cartesian2DPoint (2067, -2615),
      new Coordinate.Cartesian2DPoint (2067, -2457),
      new Coordinate.Cartesian2DPoint (1914, -2457),
      new Coordinate.Cartesian2DPoint (1443, -2457)
    ]);
  });
});


class TestSegment extends SenseMap.Segment {

}

describe('Segment', () => {
  const regionA = new SenseMap.Room(null);
  const regionB = new SenseMap.Room(null);

  test('rotate', async () => {
    const segment = new TestSegment(
      'TestSegment',
      regionA,
      regionB,
      SenseMap.Segment.ConnectionType.INTERNAL,
      Coordinate.Cartesian2DLine.fromArray([[0, 0], [1, 0]])
    );
    segment.rotate(90);
    expect(segment.line).toEqual(
      Coordinate.Cartesian2DLine.fromArray([[0, 0], [0, 1]])
    );
    segment.rotate(-90);
    expect(segment.line).toEqual(
      Coordinate.Cartesian2DLine.fromArray([[0, 0], [1, 0]])
    );
    segment.rotate(-90);
    expect(segment.line).toEqual(
      Coordinate.Cartesian2DLine.fromArray([[0, 0], [0, -1]])
    );
  });
});


function getRoomByName(level: SenseMap.Level, name: string): SenseMap.Room {
  const room = level.rooms.find(r => r.name == name);
  if (room === undefined) {
    throw new Error('Unable to find living room')
  }
  return room;
}

function getExternalPassage(room: SenseMap.Room): SenseMap.Segment {
  const segments = [...room.segments].filter(
    s => (
      s.connection == SenseMap.Segment.ConnectionType.EXTERNAL &&
        s.b == null &&
        s instanceof SenseMap.Passage
    )
  );
  if (segments.length != 1) {
    throw new Error('Unable to find single external passage')
  }
  return segments[0];
}
