/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as kiwi from '@lume/kiwi';

import * as Braille from '../braille';
import * as Coordinate from '../model/coordinate';
import * as DeviceMap from '../model/device-map';
import * as SenseMap from '../model/sense-map';
import * as Service from './layout-service';
import { logger } from '../logging';


export class LayoutService implements Service.LayoutService<DeviceMap.Map>  {


  public readonly dimensions: DeviceMap.DeviceDimensions;


  public constructor(dimensions: DeviceMap.DeviceDimensions) {
    this.dimensions = dimensions;
  }

  /**
   * Transforms a SenseMap region into a DeviceMap.
   *
   * @returns a promise that will resolve to a DeviceMap
   * representation of the input SenseMap.
   * @param owner map that owns the given region
   * @param input - region to be converted
   */
  public async layoutRegion(source: SenseMap.Map,
                            input: SenseMap.Region): Promise<DeviceMap.Map> {
    const name = (source.levels[0] === input ? source.name : input.name) || '';
    const output = new ColouredMap(name || '', this.dimensions);
    if (output.canLabel) {
      output.drawLabel();
    }

    const solver = new kiwi.Solver();
    const layout = new RegionLayout(
      solver,
      source,
      input,
      output
    );
    solver.updateVariables();

    logger.info(`Device dimensions: ${output.pinColumns}, ${output.pinRows}`);
    logger.info(`Solved level.a: ${layout.a.x.value()}, ${layout.a.y.value()}`);
    logger.info(`Solved level.b: ${layout.b.x.value()}, ${layout.b.y.value()}`);
    logger.info(`Solved aspectRatio: ${layout.b.x.value() / layout.b.y.value()}`);

    layout.draw();

    return output;
  }

}


/**
 * A DeviceMap that supports colouring pins for debugging.
 *
 * By default, the value of `ColouredMap.defaultColour` will be used
 * for drawing operations. To change the colour of the next operation,
 * set the `nextColour` property. It will be reset to the default at
 * the end of the operation.
 */
export class ColouredMap extends DeviceMap.Map {

  public static readonly defaultColour = 'black';

  public nextColour: string = ColouredMap.defaultColour;
  public readonly pinColours: string[];

  private stillDrawing = false;

  constructor(name: string, dimensions: DeviceMap.DeviceDimensions) {
    super(name, dimensions);
    this.pinColours = new Array(
      dimensions.pinColumns * dimensions.pinRows
    ).fill(this.nextColour);
  }

  public drawLabel() {
    super.drawLabel();
    this.nextColour = ColouredMap.defaultColour;
  }

  public drawCell(cell: Braille.BrailleCell,
                  at: Coordinate.Cartesian2DPoint) {
    super.drawCell(cell, at);
    this.nextColour = ColouredMap.defaultColour;
  }

  public drawPoint(point: Coordinate.Cartesian2DPoint, state: boolean) {
    super.drawPoint(point, state);
    this.nextColour = ColouredMap.defaultColour;
  }

  public drawLine(line: Coordinate.Cartesian2DLine, state: boolean) {
    super.drawLine(line, state);
    if (!this.stillDrawing) {
      this.nextColour = ColouredMap.defaultColour;
    }
  }

  public drawRectangle(rectangle: Coordinate.Cartesian2DRectangle, state: boolean) {
    this.stillDrawing = true;
    super.drawRectangle(rectangle, state);
    this.stillDrawing = false;
    this.nextColour = ColouredMap.defaultColour;
  }

  public _setPin(x: number, y: number, value: boolean) {
    super._setPin(x, y, value);
    this.pinColours[x + (y * this.pinColumns)] = this.nextColour;
  }
}

/**
 * Base class laying out components of a DeviceMap using Kiwi.
 *
 * This class contains convenience properties and methods commonly
 * used by other layout classes.
 */
abstract class BaseLayout {

  /**
   * Input SenseMap being laid out.
   */
  readonly context: LayoutContext;

  constructor(context: LayoutContext) {
    this.context = context;
  }

  /**
   * Draws this layout onto the device.
   *
   * Concrete subclasses must define how they are drawn, including
   * any nested layouts.
   */
  abstract draw(): void;

  /**
   * Adds an equality constraint to the solver.
   */
  equalTo(lhs: kiwi.Expression | kiwi.Variable,
          rhs: kiwi.Expression | kiwi.Variable | number,
          strength: number = kiwi.Strength.required) {
    this.context.solver.addConstraint(
      new kiwi.Constraint(
        lhs,
        kiwi.Operator.Eq,
        rhs,
        strength
      )
    );
  }

  /**
   * Adds a less than or equal to constraint to the solver.
   */
  lessOrEqual(lhs: kiwi.Expression | kiwi.Variable,
              rhs: kiwi.Expression | kiwi.Variable | number,
              strength: number = kiwi.Strength.required) {
    this.context.solver.addConstraint(
      new kiwi.Constraint(
        lhs,
        kiwi.Operator.Le,
        rhs,
        strength
      )
    );
  }

  /**
   * Adds a greater than or equal to constraint to the solver.
   */
  greaterOrEqual(lhs: kiwi.Expression | kiwi.Variable,
                 rhs: kiwi.Expression | kiwi.Variable | number,
                 strength: number = kiwi.Strength.required) {
    this.context.solver.addConstraint(
      new kiwi.Constraint(
        lhs,
        kiwi.Operator.Ge,
        rhs,
        strength
      )
    );
  }

}


/**
 * Context object for layout classes.
 */
class LayoutContext {

  /**
   * Solver instance to be used for layout.
   */
  readonly solver: kiwi.Solver;

  /**
   * Input SenseMap being laid out.
   */
  readonly map: SenseMap.Map;

  /**
   * Input Region being laid out.
   */
  public readonly region: SenseMap.Region;

  /**
   * Output DeviceMap being laid out.
   */
  public readonly device: ColouredMap;

  /**
   * Output DeviceMap's bounds.
   */
  public get deviceBounds() {
    if (this._deviceBounds === null) {
      throw new Error('Device bounds have not been set');
    }
    return this._deviceBounds;
  }

  /**
   * Lazily set DeviceMap's bounds.
   */
  public set deviceBounds(bounds: RectangleLayout) {
    if (this._deviceBounds !== null) {
      throw new Error('Device bounds are already set');
    }
    this._deviceBounds = bounds;
  }

  private _deviceBounds: RectangleLayout | null = null;

  /**
   * Returns all known coordinate layouts.
   */
  public get allCoordinates() {
    return [...this.coordinates.values()];
  }

  // Cache of already constructed coordinate layouts
  private readonly coordinates: Map<string,CoordinateLayout> = new Map();

  constructor(solver: kiwi.Solver,
              map: SenseMap.Map,
              region: SenseMap.Region,
              device: ColouredMap) {
    this.solver = solver;
    this.map = map;
    this.region = region;
    this.device = device;
  }

  /**
   * Returns a coordinate layout for a point.
   *
   * This ensures the same layout is returned for the same (x, y)
   * coordinates, and hence may be shared between higher-level objects
   * like wall sections, so that for example two segments with the
   * same endpoint are using the same coordinate layout.
   */
  public getCoordinateforSenseMapPoint(
    point: Coordinate.Cartesian2DPoint
  ): CoordinateLayout {
    const key = `${point}`;
    let coordinate = this.coordinates.get(key);
    if (coordinate === undefined) {
      coordinate = new CoordinateLayout(this);
      coordinate.suggestFromSenseMapValues(point);
      this.coordinates.set(key, coordinate);
    }
    return coordinate;
  }

};


/**
 * An arbitrary x, y point on the DeviceMap.
 *
 * These by default will not be constrained in any way, but if a
 * SenseMap point is suggested, then it will be constrained to have a
 * relative position in the DeviceMap equal to its relative position
 * in the SenseMap.
 */
class CoordinateLayout extends BaseLayout {

  /**
   * X-axis coordinate in DeviceMap space.
   */
  readonly x = new kiwi.Variable();

  /**
   * Y-axis coordinate in DeviceMap space.
   */
  readonly y = new kiwi.Variable();

  constructor(context: LayoutContext) {
    super(context);
    this.context.solver.addEditVariable(this.x, kiwi.Strength.medium);
    this.context.solver.addEditVariable(this.y, kiwi.Strength.medium);
  }

  /**
   * Adds constraints to ensure points remain inside device bounds.
   */
  constrainToDeviceBounds() {
    this.greaterOrEqual(this.x, this.context.deviceBounds.a.x);
    this.greaterOrEqual(this.y, this.context.deviceBounds.a.y);
    this.lessOrEqual(this.x, this.context.deviceBounds.b.x);
    this.lessOrEqual(this.y, this.context.deviceBounds.b.y);
  }

  /**
   * Adds relative constraints and suggested values based on a SenseMap point.
   */
  suggestFromSenseMapValues(mapPoint: Coordinate.Cartesian2DPoint): void {
    const deviceBounds = this.context.deviceBounds;
    const mapBounds = this.context.region.bounds;

    this.constrainToDeviceBounds();

    // Require relative position ratios to be the same as well
    const xRatio = (mapPoint.x - mapBounds.origin.x) / mapBounds.width;
    const yRatio = (mapPoint.y - mapBounds.origin.y) / mapBounds.height;
    this.equalTo(
      deviceBounds.a.x.plus(this.x),
      deviceBounds.b.x.multiply(xRatio),
      kiwi.Strength.strong
    );
    this.equalTo(
      deviceBounds.a.y.plus(this.y),
      deviceBounds.b.y.multiply(yRatio),
      kiwi.Strength.strong
    );

    this.context.solver.suggestValue(this.x, mapPoint.x);
    this.context.solver.suggestValue(this.y, mapPoint.y);
  }

  /**
   * Draws the coordinate as a single pin.
   */
  draw(): void {
    this.context.device.drawPoint(this.toDevicePoint(), true);
  }

  toDevicePoint(): Coordinate.Cartesian2DPoint {
    return new Coordinate.Cartesian2DPoint(
      Math.round(this.x.value()),
      Math.round(this.y.value()) + this.context.device.labelRows,
    );
  }

  toString(): string {
    return `${this.constructor.name}(${this.x.value()}, ${this.y.value()})`;
  }

}


/**
 * An arbitrary rectangle on the DeviceMap, defined by two opposite points.
 *
 * The two points `a` and `b` are defined so that the `x, y`
 * components of `a` are always less than or equal that of `b`.
 */
abstract class RectangleLayout extends BaseLayout {

  /**
   * Location of the first point on the DeviceMap.
   */
  readonly a: CoordinateLayout;

  /**
   * Location of the second point on the DeviceMap.
   */
  readonly b: CoordinateLayout;

  constructor(context: LayoutContext) {
    super(context);
    this.a = new CoordinateLayout(context);
    this.b = new CoordinateLayout(context);

    // a's x & y must always be less than (XXX or equal?) to b's, but
    // also should ideally remain at the same distance
    //this.lessOrEqual(this.a.x, this.b.x);
    //this.lessOrEqual(this.a.y, this.b.y);
  }

}


/**
 * Represents a complete SenseMap Region, using all non-label space on the device.
 */
class RegionLayout extends RectangleLayout {


  private readonly segments: RectangleLayout[] = [];

  constructor(solver: kiwi.Solver,
              map: SenseMap.Map,
              region: SenseMap.Region,
              device: ColouredMap) {
    super(new LayoutContext(solver, map, region, device));
    this.context.deviceBounds = this;

    // NB! This currently assumes that both the input SenseMap Region
    // (such as a Level or a Room) and output DeviceMap are such that
    // that the lowest coordinate lies on the origin at (0,0), or is
    // close enough that the eventual rounding of device pin
    // coordinates to integers place the closest point on the
    // origin. If not, gaps will appear on the top and/or left hand
    // sides.
    //
    // It would be nice if the solver could just handle that,
    // i.e. solve for non-zero lowest bounds and then just translate
    // the device map afterwards, but that's a lot more work, and
    // as-is that isn't working well after some preliminary attempts,
    // so would need some more work.
    //
    // So we assume the DeviceMap's lowest point is (0, 0), and the
    // furthest point is the number of pin columns and rows, minus the
    // rows needed for the label. These coordinates must then be
    // translated down by the label height when drawing.

    const deviceMinX = 0;
    const deviceMinY = 0;
    const deviceMaxX = device.pinColumns - 1;
    const deviceMaxY = device.pinRows - 1 - device.labelRows;

    // Constrain the layout's lower point to the origin

    this.equalTo(this.a.x, deviceMinX);
    this.equalTo(this.a.y, deviceMinY);

    // The upper point is the index of the opposite corner of the device

    this.lessOrEqual(this.b.x, deviceMaxX);
    this.equalTo(this.b.x, deviceMaxX, kiwi.Strength.strong);

    this.lessOrEqual(this.b.y, deviceMaxY);
    this.equalTo(this.b.y, deviceMaxY, kiwi.Strength.strong);

    // The aspect ratio must remain the same

    const aspectRatio = region.bounds.width / region.bounds.height;
    logger.info(`Map aspect ratio: ${aspectRatio}`);
    this.equalTo(this.b.x, this.b.y.multiply(aspectRatio));

    for (const segment of region.segments) {
      this.layoutSegment(segment);
    }
  }

  /**
   * Draws the layout's segments on the given device map.
   */
  draw(): void {
    for (const segment of this.segments) {
      segment.draw();
    }
  }


  private layoutSegment(segment: SenseMap.Segment): void {
    let layout = new WallSegmentLayout(this.context, segment)
    this.segments.push(layout);
  }

}


/**
 * A layout for a Segment.
 */
abstract class SegmentLayout extends RectangleLayout {

  public readonly segment: SenseMap.Segment;
  public readonly mapA: CoordinateLayout;
  public readonly mapB: CoordinateLayout;

  constructor(context: LayoutContext,
              segment: SenseMap.Segment) {
    super(context);
    this.segment = segment;
    this.mapA = context.getCoordinateforSenseMapPoint(segment.line.a);
    this.mapB = context.getCoordinateforSenseMapPoint(segment.line.b);

    // All of the three main segments are effectively two pins
    // thick. This is implemented by taking the SenseMap coordinates
    // as the center of the resulting rectangle, with 1 pin of padding
    // all around it.
    //
    // So for each segment, create two more coordinates, constrain to
    // be the same values for the same coordinates, and the same
    // relative magnitude apart as in the SenseMap.

    this.equalTo(this.a.x.minus(0.5), this.mapA.x);
    this.equalTo(this.a.y.minus(0.5), this.mapA.y);
    this.equalTo(this.b.x.plus(0.5), this.mapB.x);
    this.equalTo(this.b.y.plus(0.5), this.mapB.y);

    this.a.constrainToDeviceBounds();
    this.b.constrainToDeviceBounds();
  }

}

class WallSegmentLayout extends SegmentLayout {

  draw(): void {
    const a = this.a.toDevicePoint();
    const b = this.b.toDevicePoint();
    const rect = Coordinate.Cartesian2DRectangle.fromPoints(a, b);
    this.context.device.drawRectangle(rect, true);
  }

}
