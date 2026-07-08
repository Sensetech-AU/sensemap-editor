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
    logger.info(`Device bounds: ${layout.context.deviceBounds}`);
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
  public readonly deviceBounds: Coordinate.Cartesian2DRectangle;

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
              device: ColouredMap,
              deviceBounds: Coordinate.Cartesian2DRectangle) {
    this.solver = solver;
    this.map = map;
    this.region = region;
    this.device = device;
    this.deviceBounds = deviceBounds;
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

    const origin = context.deviceBounds.origin;
    const extent = context.deviceBounds.opposite;
    this.greaterOrEqual(this.x, origin.x);
    this.greaterOrEqual(this.y, origin.y);
    this.lessOrEqual(this.x, extent.x);
    this.lessOrEqual(this.y, extent.y);
  }

  /**
   * Adds relative constraints and suggested values based on a SenseMap point.
   */
  suggestFromSenseMapValues(mapPoint: Coordinate.Cartesian2DPoint): void {
    const deviceOrigin = this.context.deviceBounds.origin;
    const deviceExtent = this.context.deviceBounds.opposite;
    const mapBounds = this.context.region.bounds;

    // Require relative position ratios to be the same as well
    const xRatio = (mapPoint.x - mapBounds.origin.x) / mapBounds.width;
    const yRatio = (mapPoint.y - mapBounds.origin.y) / mapBounds.height;
    this.equalTo(
      this.x.plus(deviceOrigin.x),
      deviceExtent.x * xRatio,
      kiwi.Strength.strong
    );
    this.equalTo(
      this.y.plus(deviceOrigin.y),
      deviceExtent.y * yRatio,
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

    // a's x & y must always be less than (XXX or equal?)
    this.lessOrEqual(this.a.x, this.b.x);
    this.lessOrEqual(this.a.y, this.b.y);
  }

}


/**
 * Represents a complete SenseMap Region, using all non-label space on the device.
 */
class RegionLayout extends BaseLayout {


  private readonly segments: RectangleLayout[] = [];

  constructor(solver: kiwi.Solver,
              map: SenseMap.Map,
              region: SenseMap.Region,
              device: ColouredMap) {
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

    super(
      new LayoutContext(
        solver,
        map,
        region,
        device,
        Coordinate.Cartesian2DRectangle.fromPoints(
          new Coordinate.Cartesian2DPoint(deviceMinX, deviceMinY),
          new Coordinate.Cartesian2DPoint(deviceMaxX, deviceMaxY)
        )
      )
    );

    for (const segment of region.segments) {
      this.layoutSegment(segment);
    }

    const features: SenseMap.Feature[] = (region instanceof SenseMap.Level)
      ? region.rooms.map(r => [...r.features]).flat()
      : [ ...region.features ];
    for (const feature of features) {
      for (const segment of feature.segments) {
        this.segments.push(new FeatureSegmentLayout(this.context, segment));
      }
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
    let layout: RectangleLayout | null = null;
    if (segment instanceof SenseMap.Wall) {
      layout = new WallSegmentLayout(this.context, segment)
    } else if (segment instanceof SenseMap.Window) {
      layout = new LabelledSegmentLayout(
        this.context,
        segment,
        Braille.getEnglishCell('w')
      );
    } else if (segment instanceof SenseMap.Passage) {
      layout = new LabelledSegmentLayout(
        this.context,
        segment,
        Braille.getEnglishCell('d')
      );
    } else if (segment instanceof SenseMap.Partition) {
      // Don't display partitions - there will need to be an object
      // added to the map to account for things like kitchen counter
      // tops
    } else {
      throw new Error(`Unhanded segment type: ${segment.constructor.name}`);
    }

    if (layout != null) {
      this.segments.push(layout);
    }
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

    const bounds = segment.line.bounds;
    this.mapA = context.getCoordinateforSenseMapPoint(bounds.origin);
    this.mapB = context.getCoordinateforSenseMapPoint(bounds.opposite);
  }

}


abstract class ThickSegmentLayout extends SegmentLayout {

  constructor(context: LayoutContext,
              segment: SenseMap.Segment) {
    super(context, segment);
    // Thick segments are intended to be two pins thick. This is
    // implemented by taking the SenseMap coordinates as the center of
    // the resulting rectangle, with 1 pin of padding.
    //
    // So for each segment, create two more coordinates, constrain to
    // be the same values for the same coordinates, and the same
    // relative magnitude apart as in the SenseMap.

    this.equalTo(this.a.x, this.mapA.x);
    this.equalTo(this.a.y, this.mapA.y);
    this.equalTo(this.b.x.minus(1), this.mapB.x);
    this.equalTo(this.b.y.minus(1), this.mapB.y);
  }

}


class WallSegmentLayout extends ThickSegmentLayout {

  draw(): void {
    const a = this.a.toDevicePoint();
    const b = this.b.toDevicePoint();
    const rect = Coordinate.Cartesian2DRectangle.fromPoints(a, b);
    this.context.device.drawRectangle(rect, true);
  }

}


/**
 * A rectangle layout that has a cantered BrailleLayout.
 *
 * The BrailleLayout is centred with respect to this layout's `a` and
 * `b, but may be larger than the rectangle formed by these.
 */
class LabelledSegmentLayout extends ThickSegmentLayout {

  public readonly label: RectangleLayout;
  public readonly centre: CoordinateLayout;

  constructor(context: LayoutContext,
              segment: SenseMap.Segment,
              label: Braille.BrailleCell) {
    super(context, segment);
    this.label = new BorderLayout(
      this.context,
      new BrailleLayout(this.context, label),
      false,
      false
    );

    // Since Braille cells are 2x3, also need to be padded, we won't
    // always be able to centre them exactly, and for thin rect's
    // (think 2-pin wide walls or 1-pin wide fixutres) the cell will
    // actually be higher and/or wider than the rect, and may stick
    // out on one side or the other.
    //
    // So rather than messaging around with all the different cases
    // that entails, determine a centre point and constrain both outer
    // labelled rect and label rect to that.

    this.centre = new CoordinateLayout(this.context);

    // Centre point must always be the centre of the this rect's bounds
    this.equalTo(
      this.mapA.x.plus(this.mapB.x.minus(this.mapA.x).divide(2)),
      this.centre.x
    );
    this.equalTo(
      this.mapA.y.plus(this.mapB.y.minus(this.mapA.y).divide(2)),
      this.centre.y
    );

    // Label's rect must always include the centre
    this.greaterOrEqual(this.centre.x, this.label.a.x);
    this.greaterOrEqual(this.centre.y, this.label.a.y);
    this.lessOrEqual(this.centre.x, this.label.b.x);
    this.lessOrEqual(this.centre.y, this.label.b.y);

    // Label's rect should be centred, but okay if not.
    this.equalTo(
      this.centre.x,
      this.label.a.x.plus(this.label.b.x.minus(this.label.a.x).divide(2)),
      kiwi.Strength.strong
    );
    this.equalTo(
      this.centre.y,
      this.label.a.y.plus(this.label.b.y.minus(this.label.a.y).divide(2)),
      kiwi.Strength.strong
    );
  }

  draw(): void {
    this.label.draw();
  }

}


class FeatureSegmentLayout extends SegmentLayout {

  constructor(context: LayoutContext,
              segment: SenseMap.Segment) {
    super(context, segment);
    this.equalTo(this.a.x, this.mapA.x);
    this.equalTo(this.a.y, this.mapA.y);
    this.equalTo(this.b.x, this.mapB.x);
    this.equalTo(this.b.y, this.mapB.y);
  }

  draw(): void {
    const a = this.a.toDevicePoint();
    const b = this.b.toDevicePoint();
    const rect = Coordinate.Cartesian2DRectangle.fromPoints(a, b);
    this.context.device.drawRectangle(rect, true);
  }

}


/**
 * A 2x3 rectangle displacing a Braille cell.
 */
class BrailleLayout extends RectangleLayout {

  public readonly cell: Braille.BrailleCell;

  constructor(context: LayoutContext,
              cell: Braille.BrailleCell) {
    super(context);
    this.cell = cell;

    // Braille cells are always 2x3, so ensure a and b are always that
    // far apart, but the points are inclusive, so subtract 1 from
    // each dimension
    this.equalTo(this.a.x.plus(2 - 1), this.b.x);
    this.equalTo(this.a.y.plus(3 - 1), this.b.y);
  }

  draw(): void {
    this.context.device.drawCell(this.cell, this.a.toDevicePoint());
  }
}


/**
 * A rectangle layout that can contain another rectangle layout.
 */
abstract class ContainerLayout extends RectangleLayout {

  public readonly inner: RectangleLayout;

  constructor(context: LayoutContext,
              inner: RectangleLayout) {
    super(context);
    this.inner = inner;

    // This rect's a must be less than the inner's, and b larger than
    // the inner's.
    this.lessOrEqual(this.a.x, inner.a.x);
    this.lessOrEqual(this.a.y, inner.a.y);
    this.greaterOrEqual(this.b.x, inner.b.x);
    this.greaterOrEqual(this.b.y, inner.b.y);
  }

  draw(): void {
    this.inner.draw()
  }

}


/**
 * A container layout with a collapsible border of pins around it.
 */
class BorderLayout extends ContainerLayout {

  public filled: boolean;
  public required: boolean;

  constructor(context: LayoutContext,
              inner: RectangleLayout,
              filled: boolean,
              required: boolean) {
    super(context, inner);
    this.filled = filled;
    this.required = required;

    if (!required) {
      // This rect's bounds must not be more than 1 pin away from that
      // of the inner rect's
      this.greaterOrEqual(this.a.x.plus(1), inner.a.x);
      this.greaterOrEqual(this.a.y.plus(1), inner.a.y);
      this.lessOrEqual(this.b.x.minus(1), inner.b.x);
      this.lessOrEqual(this.b.y.minus(1), inner.b.y);

      // It would be nice if they were exactly 1 pin away, but it's okay
      // if its not
      this.greaterOrEqual(this.a.x.plus(1), inner.a.x, kiwi.Strength.medium);
      this.greaterOrEqual(this.a.y.plus(1), inner.a.y, kiwi.Strength.medium);
      this.lessOrEqual(this.b.x.minus(1), inner.b.x, kiwi.Strength.medium);
      this.lessOrEqual(this.b.y.minus(1), inner.b.y, kiwi.Strength.medium);
    } else {
      // This rect's bounds must be 1 pin away from that of the inner
      // rect's, unless it's along an edge
      this.equalTo(this.a.x.plus(1), inner.a.x);
      this.equalTo(this.a.y.plus(1), inner.a.y);
      this.equalTo(this.b.x.minus(1), inner.b.x);
      this.equalTo(this.b.y.minus(1), inner.b.y);
    }
  }

}
