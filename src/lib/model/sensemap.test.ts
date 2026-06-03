/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import { IDBFactory } from 'fake-indexeddb';

import * as SenseMap from './sensemap';
import * as Storage from '../storage';

describe('SenseMap', () => {
  test('constructor', () => {
    const map = new SenseMap.SenseMap('test sense-map');
    expect(map.name).toBe('test sense-map');
  });

  test('persistence', async () => {
    const map = new SenseMap.SenseMap('test sense-map');

    const store = new Storage.IndexDbStore<SenseMap.SenseMap>(
      SenseMap.SenseMap
    );
    await store.initialise(new IDBFactory());
    await store.create(map);
    await store.load(map.id);
  });
});
