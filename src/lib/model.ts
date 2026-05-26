/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import { Temporal } from 'temporal-polyfill-lite';
import * as Braille from './braille';
import { UUID, newUuid } from './util';
import { logger } from './logging';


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


/**
 * A SenseMap hardware device pin configuration and per-pin state.
 *
 * This class represents the pin configuration of a SenseMap device
 * held in portrait mode.
 *
 * The dimensions of the pin matrix for a device is represented using
 * the read-only properties `pinColumns` (x-axis or width) and
 * `pinRows` (y-axis or height).
 *
 * Pin state is given by the boolean values of the read-only `pins`
 * property, an array of Boolean elements which is initialised to be
 * exactly `pinColumns × pinRows` long, and the length of which should
 * never be modified. `The 0th element of * `pins` is the origin, at
 * the top left hand corner of the device when held in normal portrait
 * orientation. If rotated, the origin does not change. The array is
 * scanned row-wise, which is to say the elements after the 0th are in
 * the same row until the `pinColumns`th element is reached, which
 * will be in the next row down. If a value of the array is `true`,
 * this indicates the corresponding pin should be in the raised state.
 *
 * Device maps typically have a row of Braille cells at the top,
 * starting with a 4x3 Sensemap `... ` indicator, known as a label,
 * where the entity name of the maps will be rendered if present and
 * the pin configuration is large enough to do so.
 */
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

  /**
   * Determines if this map is large enough to show a label.
   */
  get canLabel() {
    return (this.pinColumns >= 6 && this.pinRows >= 3);
  }

  /**
   * Clears the label area and draws the label, if the map is large enough
   */
  updateLabel() {
    if (this.canLabel) {
      // clear the area fully first
      for (let x = 0; x < this.pinColumns; x++) {
        for (let y = 0; y < 4; y++) {
          this.setPin(x, y, false);
        }
      }

      // write a logo marker
      this.setPin(0, 1, true);
      this.setPin(1, 1, true);
      this.setPin(2, 1, true);

      // translate name to braille and display at the top of the map
      const name = this.name || '';
      let count = 0;
      let x  = 4;
      let y  = 0;
      for (const cell of Braille.englishToBraille(name)) {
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

  /**
   * Sets the value of a pin by its (x, y) coordinate.
   *
   * @throws {RangeError} if the given coordinate are out of bounds
   */
  setPin(x: number, y: number, value: boolean) {
    if (x < 0 || y < 0 || x >= this.pinColumns || y >= this.pinRows) {
      throw new RangeError(
        `Location (${x}, ${y}) is outside device bounds (${this.pinColumns}, ${this.pinRows})`
      );
    }
    this.pins[x + (y * this.pinColumns)] = value;
  }

}
