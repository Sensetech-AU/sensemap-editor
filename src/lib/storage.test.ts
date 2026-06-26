/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import { IDBFactory } from 'fake-indexeddb';

import * as Base from './model/base';
import * as Storage from './storage';


class TestEntity extends Base.Entity {

  constructor(name: string) {
    super(name);
  }

}

class TestEntityAdaptor extends Base.EntityStorageAdaptor<TestEntity> {

  constructor() {
    super(TestEntity.name, TestEntity);
  }

}

Base.StorageAdaptor.registerAdaptor(TestEntity, new TestEntityAdaptor());


describe("IndexDbStore", () => {
  test('Initialise', async () => {
    const idbs = new Storage.IndexDbStore<TestEntity>(TestEntity);
    expect(idbs.isInitialised).toBe(false);
    await idbs.initialise(new IDBFactory());
    expect(idbs.isInitialised).toBe(true);
    await idbs.close();
    expect(idbs.isInitialised).toBe(false);
  });

  test('Round trip entity storage', async () => {
    const idbs = new Storage.IndexDbStore<TestEntity>(TestEntity);
    await idbs.initialise(new IDBFactory());

    const e1 = new TestEntity('test-round-trip');

    await idbs.create(e1);
    const e2 = await idbs.load(e1.id);

    expect(e2).toBeDefined();
    expect(e2).not.toBe(e1);
    expect(e2.id).toEqual(e1.id);
    expect(e2.name).toEqual(e1.name);
    expect(e2.createdAt).toEqual(e1.createdAt);
    expect(e2.updatedAt).toEqual(e1.updatedAt);
  });

  test('List multiple entities', async () => {
    const idbs = new Storage.IndexDbStore<TestEntity>(TestEntity);
    await idbs.initialise(new IDBFactory());

    await idbs.create(new TestEntity('test-list-1'));
    await idbs.create(new TestEntity('test-list-2'));
    const entities = await idbs.list();

    expect(entities.length).toBe(2);

    const sorted = entities.toSorted(
      (a, b) => { return (a.name ?? "").localeCompare(b.name || "") | 0 }
    );
    expect(sorted[0].name).toEqual('test-list-1');
    expect(sorted[1].name).toEqual('test-list-2');
  });

  test('Update entity', async () => {
    const idbs = new Storage.IndexDbStore<TestEntity>(TestEntity);
    await idbs.initialise(new IDBFactory());

    const e1 = new TestEntity('test-update');
    expect(
      e1.createdAt.epochMilliseconds
    ).toBe(
      e1.updatedAt.epochMilliseconds
    );

    await delay(10);
    await idbs.create(e1);
    expect(
      e1.createdAt.epochMilliseconds
    ).not.toBe(
      e1.updatedAt.epochMilliseconds
    );
    const e1CreatedAt = e1.createdAt;
    const e1UpdatedAt = e1.updatedAt;

    await delay(10);
    e1.name = 'test-updated';
    await idbs.update(e1);
    const e2 = await idbs.load(e1.id);

    expect(e2).toBeDefined();
    expect(e2).not.toBe(e1);
    expect(e2.id).toEqual(e1.id);
    expect(e2.name).toEqual('test-updated');
    expect(
      e2.createdAt.epochMilliseconds
    ).toBe(
      e1CreatedAt.epochMilliseconds
    );
    expect(
      e2.updatedAt.epochMilliseconds
    ).not.toBe(
      e1UpdatedAt.epochMilliseconds
    );
  });

  test('Remove entity', async () => {
    const idbs = new Storage.IndexDbStore<TestEntity>(TestEntity);
    await idbs.initialise(new IDBFactory());

    const e1 = new TestEntity('test-remove');

    await idbs.create(e1);
    const e2 = await idbs.load(e1.id);
    expect(e2).toBeDefined();

    await idbs.remove(e1.id);

    await expect(
      () => idbs.load(e1.id)
    ).rejects.toThrow(`No entity found with id: ${e1.id}`);
  });

  test('has', async () => {
    const idbs = new Storage.IndexDbStore<TestEntity>(TestEntity);
    await idbs.initialise(new IDBFactory());

    const e = new TestEntity('test-round-trip');

    expect(await idbs.has(e.id)).toBe(false);

    await idbs.create(e);
    expect(await idbs.has(e.id)).toBe(true);

    await idbs.remove(e.id);
    expect(await idbs.has(e.id)).toBe(false);
  });

  test('import', async () => {
    const idbs = new Storage.IndexDbStore<TestEntity>(TestEntity);
    await idbs.initialise(new IDBFactory());

    const e = new TestEntity('test-round-trip');
    expect(await idbs.has(e.id)).toBe(false);

    await idbs.import([
      Base.StorageAdaptor.adaptorForClass(TestEntity).marshalInstance(e)
    ]);
    expect(await idbs.has(e.id)).toBe(true);
  });

  test('export', async () => {
    const idbs = new Storage.IndexDbStore<TestEntity>(TestEntity);
    await idbs.initialise(new IDBFactory());

    const e = new TestEntity('test-round-trip');
    await idbs.create(e);

    expect(
      await idbs.export()
    ).toEqual(
      [Base.StorageAdaptor.adaptorForClass(TestEntity).marshalInstance(e)]
    );
  });

});


function delay(ms: number) {
  return new Promise( resolve => setTimeout(resolve, ms) );
}
