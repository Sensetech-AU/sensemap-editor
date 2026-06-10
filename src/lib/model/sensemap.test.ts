/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import { IDBFactory } from 'fake-indexeddb';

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
});


function getRoomByName(level: SenseMap.Level, name: string): SenseMap.Room {
  const room = level.rooms.find(r => r.name == name);
  if (room === undefined) {
    throw new Error('Unable to find living room')
  }
  return room;
}
