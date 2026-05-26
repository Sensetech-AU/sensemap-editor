/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import { Temporal } from 'temporal-polyfill-lite';

import { UUID, newUuid } from '../util';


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

  /** Unique UUID for the entity. */
  readonly id: UUID

  /** Optional human readable name of the entity. */
  name: string | null

  /** Instant the entity was constructed. */
  readonly createdAt: Temporal.Instant
  private _updatedAt: Temporal.Instant

  /** Instant the entity was last constructed or persisted in a `Store`. */
  get updatedAt(): Temporal.Instant {
    return this._updatedAt;
  }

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

  // Internal use only
  __touch(timestamp: Temporal.Instant | null) {
    this._updatedAt = timestamp || Temporal.Now.instant();
  }

}
