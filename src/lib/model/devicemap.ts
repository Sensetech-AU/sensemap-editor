/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as Base from './base';
import * as Braille from '../braille';
import * as Coordinate from './coordinate';
import * as Json from '../json';
import { logger } from '../logging';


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
export class Map extends Base.Entity {

  public readonly pinColumns: number;
  public readonly pinRows: number;
  public readonly pins: boolean[];

  constructor(name: string, pinColumns: number, pinRows: number) {
    super(name);
    this.pinColumns = pinColumns;
    this.pinRows = pinRows;
    this.pins = new Array(pinColumns * pinRows).fill(false);
  }

  /**
   * Determines if this map is large enough to show a label.
   */
  public get canLabel() {
    return (this.pinColumns >= 6 && this.pinRows >= 3);
  }

  /**
   * Determines if this map's name is non-trivial.
   */
  public get hasLabel() {
    return (this.name != null && this.name.length > 0);
  }

  /**
   * Return the number of rows consumed by the label.
   */
  public get labelRows() {
    return this.hasLabel ? 4 : 0;
  }

  /**
   * Returns the state of a pin at a specific point.
   */
  public getPinState(point: Coordinate.Cartesian2DPoint): boolean {
    if (point.x < 0 ||
      point.y < 0 ||
      point.x >= this.pinColumns ||
      point.y >= this.pinRows) {
      throw new RangeError(
        `Location (${point.x}, ${point.y}) is outside device bounds (${this.pinColumns}, ${this.pinRows})`
      );
    }
    return this.pins[point.x + (point.y * this.pinColumns)];
  }

  public clear() {
    this.pins.fill(false);
  }

  /**
   * Clears the label area and draws the label, if the map is large enough
   */
  public drawLabel() {
    if (this.canLabel) {
      // clear the area fully first
      for (let x = 0; x < this.pinColumns; x++) {
        for (let y = 0; y < this.labelRows; y++) {
          this._setPin(x, y, false);
        }
      }

      // write a logo marker
      this._setPin(0, 1, true);
      this._setPin(1, 1, true);
      this._setPin(2, 1, true);

      // translate name to braille and display at the top of the map
      const name = this.name || '';
      let count = 0;
      let x  = this.labelRows;
      let y  = 0;
      for (const cell of Braille.englishToBraille(name.toLocaleLowerCase())) {
        try {
          this.drawCell(cell, new Coordinate.Cartesian2DPoint(x, y));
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
   * Draws a Braille cell
   *
   * @param cell - cell to be drawn
   * @param at - location of the point closest to the origin to draw
   * the first cell dot
   * @throws {RangeError} if any of the cells dots are drawn out of bounds
   */
  public drawCell(cell: Braille.BrailleCell,
                  at: Coordinate.Cartesian2DPoint) {
    logger.debug(`${this}.drawCell(${cell}, ${at})`);
    const x1 = at.x;
    const x2 = at.x + 1;
    const y = at.y;
    this._setPin(x1, y, cell.dots[0]);
    this._setPin(x1, y + 1, cell.dots[1]);
    this._setPin(x1, y + 2, cell.dots[2]);
    this._setPin(x2, y, cell.dots[3]);
    this._setPin(x2, y + 1, cell.dots[4]);
    this._setPin(x2, y + 2, cell.dots[5]);
  }

  /**
   * Set a specific point, raised or lowered.
   *
   * @param line - line to be drawn
   * @throws {RangeError} if the given coordinate are out of bounds
   */
  public drawPoint(point: Coordinate.Cartesian2DPoint, state: boolean) {
    logger.debug(`${this}.drawPoint(${point}, ${state})`);
    this._setPin(point.x, point.y, state);
  }


    /**
   * Draws a line of pins, raised or lowered.
   *
   * @param line - line to be drawn
   * @throws {RangeError} if the given coordinate are out of bounds
   */
  public drawLine(line: Coordinate.Cartesian2DLine, state: boolean) {
    logger.debug(`${this}.drawLine(${line}, ${state})`);
    // https://en.wikipedia.org/wiki/Bresenham%27s_line_algorithm
    let aX = line.a.x;
    let aY = line.a.y + this.labelRows;
    const bX = line.b.x;
    const bY = line.b.y + this.labelRows;
    const dX = Math.abs(bX - aX);
    const sX = aX < bX ? 1 : -1;
    const dY = -Math.abs(bY - aY);
    const sY = aY < bY ? 1 : -1;
    let error = dX + dY;

    while (true) {
      this._setPin(aX, aY, state);
      let e2 = 2 * error;
      if (e2 >= dY) {
        if (aX == bX) {
          break;
        }
        error = error + dY;
        aX+= sX;
      }
      if (e2 <= dX) {
        if (aY == bY) {
          break;
        }
        error += dX;
        aY += sY;
      }
    }
  }

  /**
   * Draws a line of pins, raised or lowered.
   *
   * @param line - line to be drawn
   * @throws {RangeError} if the given coordinate are out of bounds
   */
  public drawRectangle(rectangle: Coordinate.Cartesian2DRectangle, state: boolean) {
    logger.debug(`${this}.drawRectangle(${rectangle}, ${state})`);
    const p1 = rectangle.origin;
    const p4 = rectangle.opposite;
    const p2 = new Coordinate.Cartesian2DPoint(p1.x, p4.y);
    const p3 = new Coordinate.Cartesian2DPoint(p4.x, p1.y);
    this.drawLine(new Coordinate.Cartesian2DLine(p1, p2), state);
    this.drawLine(new Coordinate.Cartesian2DLine(p1, p3), state);
    this.drawLine(new Coordinate.Cartesian2DLine(p2, p4), state);
    this.drawLine(new Coordinate.Cartesian2DLine(p3, p4), state);
  }

  public toString(): string {
    return `${this.constructor.name}(name: ${this.name})`;
  }

  /**
   * Sets the value of a pin by its (x, y) coordinate.
   *
   * @throws {RangeError} if the given coordinate are out of bounds
   */
  _setPin(x: number, y: number, value: boolean) {
    if (x < 0 || y < 0 || x >= this.pinColumns || y >= this.pinRows) {
      throw new RangeError(
        `Location (${x}, ${y}) is outside device bounds (${this.pinColumns}, ${this.pinRows})`
      );
    }
    this.pins[x + (y * this.pinColumns)] = value;
  }

}


export class DeviceDimensions {

  readonly pinColumns: number;
  readonly pinRows: number;

  constructor(
    pinColumns: number,
    pinRows: number) {
    this.pinColumns = pinColumns;
    this.pinRows = pinRows;
  }

  matches(map: Map) {
    return (
      this.pinColumns == map.pinColumns &&
        this.pinRows == map.pinRows
    );
  }

  public toString(): string {
    return `${this.constructor.name}(pinColumns: ${this.pinColumns}, pinRows: ${this.pinRows})`;
  }

}

export const DefaultDimensions = new DeviceDimensions(24, 38);
export const MiniDimensions = new DeviceDimensions(5, 7);



class MapAdaptor extends Base.EntityStorageAdaptor<Map> {

  constructor() {
    super('Model.DeviceMap.Map', Map);
  }

  override marshalProperties(instance: Map): Json.Object {
    return {
      ...super.marshalProperties(instance),
      pinColumns: instance.pinColumns,
      pinRows: instance.pinRows,
      pins: instance.pins,
    };
  }

  override unmarshalProperties(data: Json.Object): Base.AttrObject {
    return {
      ...super.unmarshalProperties(data),
      pinColumns: data.pinColumns,
      pinRows: data.pinRows,
      pins: data.pins,
    };
  }

}

Base.StorageAdaptor.registerAdaptor(Map, new MapAdaptor());
