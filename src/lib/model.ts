/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import { Temporal } from 'temporal-polyfill-lite';
import { UUID, newUuid } from './util';

export class Entity {

  readonly id: UUID
  name: string | null
  readonly createdAt: Temporal.Instant
  private _updatedAt: Temporal.Instant

  get updatedAt(): Temporal.Instant {
    return this._updatedAt;
  }

  constructor(name: string | null) {
    this.id = newUuid();
    this.name = name;
    this.createdAt = this._updatedAt = Temporal.Now.instant();
  }

  __touch(timestamp: Temporal.Instant | null) {
    this._updatedAt = timestamp || Temporal.Now.instant();
  }

}
