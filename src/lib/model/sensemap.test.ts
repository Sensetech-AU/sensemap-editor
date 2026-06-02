/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import { IDBFactory } from 'fake-indexeddb';

import * as Demo from './demo';
import * as SenseMap from './sensemap';
import * as Storage from '../storage';

describe('SenseMap', () => {
  test('constructor', () => {
    const map = new SenseMap.SenseMap(
      'test sense-map',
      new SenseMap.Level(
        'test level',
        new SenseMap.Room('test room')
      )
    );
    expect(map.name).toBe('test sense-map');
  });

  test('persistence', async () => {
    const map = Demo.buildStockSensemaps()[0];

    const store = new Storage.IndexDbStore<SenseMap.SenseMap>(
      SenseMap.SenseMap
    );
    await store.initialise(new IDBFactory());
    await store.create(map);
    await store.load(map.id);
  });
});
