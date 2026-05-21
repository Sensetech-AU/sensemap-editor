/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import { Temporal } from 'temporal-polyfill-lite';
import { UUID, newUuid } from './util';


export abstract class Entity {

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


export class DeviceMap extends Entity {

  readonly pinColumns: number;
  readonly pinRows: number;
  readonly pins: boolean[];

  constructor(name: string, pinColumns: number, pinRows: number) {
    super(name);
    this.pinColumns = pinColumns;
    this.pinRows = pinRows;
    this.pins = new Array(pinColumns * pinRows).fill(false);
  }

  setPin(x: number, y: number, value: boolean) {
    if (x < 0 || y < 0 || x >= this.pinColumns || y >= this.pinRows) {
      throw new RangeError(
        `Location (${x}, ${y}) is outside device bounds (${this.pinColumns}, ${this.pinRows})`
      );
    }
    this.pins[x + (y * this.pinColumns)] = value;
  }

}
