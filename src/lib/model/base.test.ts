/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import { Temporal } from 'temporal-polyfill-lite';
import * as uuid from 'uuid';

import * as Base from './base';
import * as Json from '../json';


class TestEntity extends Base.Entity {

  member: string

  constructor(name: string) {
    super(name);
    this.member = 'initial';
  }

}

class TestEntityAdaptor extends Base.EntityStorageAdaptor<TestEntity> {

  constructor() {
    super(TestEntity.name, TestEntity);
  }

  override marshalProperties(instance: TestEntity): Json.Object {
    return {
      ...super.marshalProperties(instance),
      member: instance.member
    };
  }

  override unmarshalProperties(data: Json.Object): Base.AttrObject {
    return {
      ...super.unmarshalProperties(data),
      member: data.member
    };
  }

}

Base.StorageAdaptor.registerAdaptor(TestEntity, new TestEntityAdaptor());


describe('Entity', () => {
  test('constructor', () => {
    const entity = new TestEntity('test-ctor');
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

  test('toJson', () => {
    const entity = new TestEntity('test-to-json');
    entity.member = 'test-to-json-member'
    expect(entity.toJson()).toEqual(
      `{"__type_name":"TestEntity","id":"${entity.id}","name":"test-to-json","createdAt":${entity.createdAt.epochMilliseconds},"updatedAt":${entity.updatedAt.epochMilliseconds},"member":"test-to-json-member"}`
    );
  });

  test('from', () => {
    const entity = TestEntity.from(`{
      "__type_name": "TestEntity",
      "id":"770b6eb3-f652-41a2-9b02-20c4806cbcea",
      "name":"test-from",
      "createdAt":0,
      "updatedAt":1,
      "member":"test-from-member"
    }`);
    expect(entity.id).toBe('770b6eb3-f652-41a2-9b02-20c4806cbcea');
    expect(entity.name).toBe('test-from');
    expect(entity.createdAt).toEqual(entity.updatedAt);
    expect(entity.member).toBe('test-from-member');
    expect(entity.createdAt).toEqual(Temporal.Instant.fromEpochMilliseconds(0));
    expect(entity.updatedAt).toEqual(Temporal.Instant.fromEpochMilliseconds(1));
  });
});
