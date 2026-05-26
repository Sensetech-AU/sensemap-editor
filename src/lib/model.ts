/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import { Temporal } from 'temporal-polyfill-lite';
import * as Braille from './braille';
import { UUID, newUuid } from './util';
import { logger } from './logging';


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

  get canLabel() {
    return (this.pinColumns >= 6 && this.pinRows >= 3);
  }

  updateLabel() {
    // clear the area fully first
    for (let x = 0; x < this.pinColumns; x++) {
      for (let y = 0; y < 4; y++) {
        this.setPin(x, y, false);
      }
    }

    // write the name if there is enough physical space to do so
    const name = this.name || "";
    if (this.canLabel) {
      // write a logo marker
      this.setPin(0, 1, true);
      this.setPin(1, 1, true);
      this.setPin(2, 1, true);

      // translate name to braille and display at the top of the map
      let count = 0;
      let x  = 4;
      let y  = 0;
      for (const cell of Braille.englishToBraille(this.name || '')) {
        try {
          this.setPin(x, y, cell.dots[0]);
          this.setPin(x, y + 1, cell.dots[1]);
          this.setPin(x, y + 2, cell.dots[2]);
          this.setPin(x + 1, y, cell.dots[3]);
          this.setPin(x + 1, y + 1, cell.dots[4]);
          this.setPin(x + 1, y + 2, cell.dots[5]);
        } catch (e) {
          if (e instanceof RangeError) {
            logger.warn(
              `Not enough space to print "${name}", short by ${name.length - count}`
            );
            break;
          } else {
            throw e;
          }
        }
        x = x + 2;
        count++;
      }
    }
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
