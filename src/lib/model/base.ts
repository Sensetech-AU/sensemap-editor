/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import { Temporal } from 'temporal-polyfill-lite';

import { UUID, newUuid } from '../uuid';
import * as Json from '../json';


/**
 * An abstract base class for objects that can be stored in the storage module.
 *
 * Entities have a unique UUID identifier, a human-reaadable name, and
 * automatically track both creation and modification dates.
 *
 * Classes to be stored as top-level objects in a `Store` must extend
 * this class. Additional properties can be defined by derived
 * classes.  Note that entities are never automatically saved to a
 * store when changed, this must be manually manged.
 */
export abstract class Entity {

  static from<E extends Entity>(this: Type<E>, json: string): E {
    const data = JSON.parse(json);
    return StorageAdaptor.adaptorForClass(this).unmarshalData(data);
  }

  /** Unique UUID for the entity. */
  readonly id: UUID

  /** Optional human readable name of the entity. */
  name: string | null

  /** Instant the entity was constructed. */
  readonly createdAt: Temporal.Instant

  /** Instant the entity was last constructed or persisted in a `Store`. */
  get updatedAt(): Temporal.Instant {
    return this._updatedAt;
  }
  private _updatedAt: Temporal.Instant

  /**
   * Constructs a new entity class with an optional name.
   *
   * The `id`, `createdAt` and `updatedAt` properties will be
   * automatically set.
   *
   * @param name - optional human readable name of the entity
   */
  constructor(name: string | null) {
    this.id = newUuid();
    this.name = name;
    this.createdAt = this._updatedAt = Temporal.Now.instant();
  }

  /** Returns a representation of this entity as JSON. */
  toJson(): string {
    const data = StorageAdaptor.adaptorForInstance(this).marshalInstance(this);
    return JSON.stringify(data);
  }

  // Internal use only
  __touch(timestamp?: Temporal.Instant) {
    this._updatedAt = timestamp || Temporal.Now.instant();
  }

}


//
// Entity Serialisation/de-serialisation support
//

export interface Type<T> extends Function { new(...args: any[]): T; }

export interface AttrObject {
  [k: string]: any
}


export abstract class StorageAdaptor<T> {

  private static adaptorsByClass: Map<
    Type<object>,
    StorageAdaptor<object>
  > = new Map();

  private static adaptorsByName: Map<
    string,
    StorageAdaptor<object>
  > = new Map();

  static registerAdaptor<RT extends object>(constructor: Type<RT>,
                                            adaptor: StorageAdaptor<RT>) {
    this.adaptorsByClass.set(constructor, adaptor);
    this.adaptorsByName.set(adaptor.typeName, adaptor);
  }

  static adaptorForClass<CT extends object>(constructor: Type<CT>): StorageAdaptor<CT> {
    const adaptor = this.adaptorsByClass.get(
      constructor
    ) as StorageAdaptor<CT> | undefined;
    if (adaptor === undefined) {
      throw new Error(`No storage adaptor found for ${constructor}`);
    }
    return adaptor;
  }

  static adaptorForInstance<IT extends object>(instance: IT): StorageAdaptor<IT> {
    return this.adaptorForClass(instance.constructor as Type<IT>);
  }

  static adaptorForName<CT extends object>(name: string): StorageAdaptor<CT> {
    const adaptor = this.adaptorsByName.get(
      name
    ) as StorageAdaptor<CT> | undefined;
    if (adaptor === undefined) {
      throw new Error(`No storage adaptor found for ${name}`);
    }
    return adaptor;
  }

  public readonly typeName: string;

  constructor(typeName: string) {
    if (typeName == null) {
      throw new Error('Type name is null');
    }
    this.typeName = typeName;
  }

  abstract marshalInstance(object: T): Json.Value;

  abstract unmarshalData(data: Json.Value): T;

}


export interface ClassType {
  [k: string]: any
}

export abstract class ClassStorageAdaptor<C extends ClassType>
  extends StorageAdaptor<C> {

  static adaptorForData(data: Json.Object): StorageAdaptor<any> {
    return StorageAdaptor.adaptorForName(data['__type_name'] as string);
  }

  private readonly objectType: Type<C>;

  constructor(typeName: string, objectType: Type<C>) {
    super(typeName);
    this.objectType = objectType;
  }

  override marshalInstance(instance: C): Json.Object {
    return {
      '__type_name': this.typeName,
      ...this.marshalProperties(instance)
    }
  }

  override unmarshalData(data: Json.Object): C {
    const attrs = this.unmarshalProperties(data);
    const instance: C = Object.create(this.objectType.prototype);
    Object.assign(instance as object, attrs);
    return instance;
  }

  abstract marshalProperties(instance: C): Json.Object;

  abstract unmarshalProperties(data: Json.Object): AttrObject;

}


export abstract class EntityStorageAdaptor<E extends Entity>
  extends ClassStorageAdaptor<E> {

  constructor(typeName: string, entityType: Type<E>) {
    super(typeName, entityType);
  }

  override marshalProperties(instance: E): Json.Object {
    return {
      id: instance.id,
      name: instance.name,
      createdAt: instance.createdAt.epochMilliseconds,
      updatedAt: instance.updatedAt.epochMilliseconds
    };
  }

  override unmarshalProperties(data: Json.Object): AttrObject {
    return {
      id: data.id,
      name: data.name,
      createdAt: Temporal.Instant.fromEpochMilliseconds(data.createdAt as number),
      _updatedAt: Temporal.Instant.fromEpochMilliseconds(data.updatedAt as number)
    };
  }

}
