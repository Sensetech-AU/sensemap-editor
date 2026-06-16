/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as kiwi from '@lume/kiwi';

import * as Coordinate from '../model/coordinate';
import * as DeviceMap from '../model/device-map';
import * as SenseMap from '../model/sense-map';
import * as Service from './layout-service';
import { logger } from '../logging';


export class DeviceMapService implements Service.LayoutService<DeviceMap.Map>  {


  public readonly dimensions: DeviceMap.DeviceDimensions;


  public constructor(dimensions: DeviceMap.DeviceDimensions) {
    this.dimensions = dimensions;
  }

  /**
   * Transforms a SenseMap Level into a DeviceMap.
   *
   * @returns a promise that will resolve to a DeviceMap
   * representation of the input SenseMap.
   * @param owner map that owns the given level
   * @param input - level to be converted
   */
  public async layoutLevel(source: SenseMap.Map,
                           input: SenseMap.Level): Promise<DeviceMap.Map> {
    const output = new DeviceMap.Map(
      input.name || '', this.dimensions
    );
    if (output.canLabel) {
      output.drawLabel();
    }

    const labelOffset = 4;

    const layout = new LevelLayout(
      new kiwi.Solver(),
      source,
      input,
      new DeviceMap.DeviceDimensions(
        this.dimensions.pinColumns,
        this.dimensions.pinRows - labelOffset
      )
    );
    layout.generate();
    layout.solver.updateVariables();

    const width = Math.round(layout.width.value()) - 1;
    const height = Math.round(layout.height.value()) - 1;
    logger.info(`Solved width: ${width}`);
    logger.info(`Solved height: ${height}`);
    logger.info(`Solved aspectRatio: ${width / height}`);

    for (const point of layout.coordinates.values()) {
      point.debug(layout);
    }

    output.clear();
    for (const segment of layout.segments) {
      segment.debug()
      const line = Coordinate.Cartesian2DLine.fromArray([
        [Math.round(segment.a.x.value()), Math.round(segment.a.y.value())],
        [Math.round(segment.b.x.value()), Math.round(segment.b.y.value())]
      ]);
      //if (segment.segment instanceof SenseMap.Wall) {
        output.drawLine(line, true);
      //}
    }

    return output;
  }

}


abstract class BaseLayout {

  readonly solver: kiwi.Solver;
  readonly map: SenseMap.Map;

  constructor(solver: kiwi.Solver,
              map: SenseMap.Map) {
    this.solver = solver
    this.map = map;
  }


  // Sets a minimum and maximum value, without growing to that value
  limitTo(value: kiwi.Expression,
          minimum: number | kiwi.Expression | kiwi.Variable | number,
          maximum: number | kiwi.Expression | kiwi.Variable | number) {
    this.solver.addConstraint(
      new kiwi.Constraint(
        value,
        kiwi.Operator.Ge,
        minimum,
        kiwi.Strength.required
      )
    );
    this.solver.addConstraint(
      new kiwi.Constraint(
        value,
        kiwi.Operator.Le,
        maximum,
        kiwi.Strength.required
      )
    );
  }

  // Sets a maximum value and attempts to grow to that value
  growTo(value: kiwi.Expression,
         limit: number | kiwi.Expression | kiwi.Variable | number) {
    this.limitTo(value, 0, limit);
    this.solver.addConstraint(
      new kiwi.Constraint(
        value,
        kiwi.Operator.Eq,
        limit,
        kiwi.Strength.weak
      )
    );
  }

}


class LevelLayout extends BaseLayout {

  readonly level: SenseMap.Level;
  readonly bounds: Coordinate.Cartesian2DRectangle;
  readonly dimensions: DeviceMap.DeviceDimensions;

  readonly width = new kiwi.Variable();
  readonly height = new kiwi.Variable();
  readonly segments: SegmentLayout[];

  readonly coordinates: Map<string,PointLayout> = new Map();

  constructor(solver: kiwi.Solver,
              map: SenseMap.Map,
              level: SenseMap.Level,
              dimensions: DeviceMap.DeviceDimensions) {
    super(solver, map);
    this.level = level;
    this.bounds = level.bounds;
    this.dimensions = dimensions;
    this.segments = [...level.segments].map(
      s => new SegmentLayout(solver, map, this, s)
    );
  }

  generate() {
    logger.info(`Laying out ${this.level}`);

    const bounds = this.bounds;
    logger.info(`Bounds origin: ${bounds.origin}`);
    logger.info(`Bounds width: ${bounds.width}`);
    logger.info(`Bounds height: ${bounds.height}`);

    const width = this.width;
    this.solver.addEditVariable(width, kiwi.Strength.strong);
    this.solver.suggestValue(width, bounds.width);
    this.growTo(new kiwi.Expression(width), this.dimensions.pinColumns - 1);

    const height = this.height;
    this.solver.addEditVariable(height, kiwi.Strength.strong);
    this.solver.suggestValue(height, bounds.height);
    this.growTo(new kiwi.Expression(height), this.dimensions.pinRows - 1);

    const aspectRatio = bounds.width / bounds.height;
    logger.info(`Aspect ratio: ${aspectRatio}`);

    for (const segment of this.segments) {
      segment.generate();
    }
  }

  getCoordinateVariables(coordinate: Coordinate.Cartesian2DPoint): PointLayout {
    const key = `${coordinate}`;
    let point = this.coordinates.get(key);
    if (point === undefined) {
      point = new PointLayout(this.solver, this.map, this.bounds, coordinate);
      this.solver.addEditVariable(point.x, kiwi.Strength.medium);
      this.solver.suggestValue(point.x, coordinate.x - this.bounds.origin.x);
      this.limitTo(new kiwi.Expression(point.x), 0, this.width);

      const xRatio = coordinate.x / this.bounds.width;
      this.solver.addConstraint(
        new kiwi.Constraint(
          this.width.multiply(xRatio),
          kiwi.Operator.Eq,
          point.x,
          kiwi.Strength.strong
        )
      );

      this.solver.addEditVariable(point.y, kiwi.Strength.medium);
      this.solver.suggestValue(point.y, coordinate.y - this.bounds.origin.y);
      this.limitTo(new kiwi.Expression(point.y), 0, this.height);

      const yRatio = coordinate.y / this.bounds.height;
      this.solver.addConstraint(
        new kiwi.Constraint(
          this.height.multiply(yRatio),
          kiwi.Operator.Eq,
          point.y,
          kiwi.Strength.strong
        )
      );

      this.coordinates.set(key, point);
    }
    return point;
  }

}


class PointLayout extends BaseLayout {

  readonly bounds: Coordinate.Cartesian2DRectangle;

  readonly actual: Coordinate.Cartesian2DPoint;

  readonly x = new kiwi.Variable();
  readonly y = new kiwi.Variable();

  constructor(solver: kiwi.Solver,
              map: SenseMap.Map,
              bounds: Coordinate.Cartesian2DRectangle,
              actual: Coordinate.Cartesian2DPoint) {
    super(solver, map);
    this.bounds = bounds;
    this.actual = actual;
  }

  debug(layout: LevelLayout) {
    logger.info(`Point (${this.actual.x},${this.actual.y}) solved as: (${this.x.value().toFixed(2)},${this.y.value().toFixed(2)}), ratios: (${(this.actual.x/this.bounds.width).toFixed(2)},${(this.actual.y/this.bounds.height).toFixed(2)})/(${(this.x.value()/layout.width.value()).toFixed(2)},${(this.y.value()/layout.height.value()).toFixed(2)})`);
  }

}


class SegmentLayout extends BaseLayout {

  readonly segment: SenseMap.Segment;

  readonly a: PointLayout;

  readonly b: PointLayout;

  constructor(solver: kiwi.Solver,
              map: SenseMap.Map,
              level: LevelLayout,
              segment: SenseMap.Segment) {
    super(solver, map);
    this.segment = segment;
    this.a = level.getCoordinateVariables(segment.line.a);
    this.b = level.getCoordinateVariables(segment.line.b);
  }

  generate() {
    logger.info(`Laying out ${this.segment}`);
    const line = this.segment.line;

    // Enforce relations between line's coords. If equal they should
    // be equal, but if one is greater or less than, ensure there is
    // always 1 pin of space between them
    this.enforceOrdering(this.a.x, this.b.x, line.a.x, line.b.x, 1);
    this.enforceOrdering(this.a.y, this.b.y, line.a.y, line.b.y, 1);
  }

  debug() {
    logger.debug(`${this.segment}`);
    logger.debug(` - solved as: (${Math.round(this.a.x.value())},${Math.round(this.a.y.value())}), (${Math.round(this.b.x.value())},${Math.round(this.b.y.value())})`);
  }

  enforceOrdering(
    variableA: kiwi.Variable,
    variableB: kiwi.Variable,
    a: number,
    b: number,
    padding: number
  ) {
    if (a < b) {
      this.solver.addConstraint(
        new kiwi.Constraint(
          variableA.plus(padding),
          kiwi.Operator.Le,
          variableB,
          kiwi.Strength.required
        )
      );
    } else if (b < a) {
      this.solver.addConstraint(
        new kiwi.Constraint(
          variableB.plus(padding),
          kiwi.Operator.Le,
          variableA,
          kiwi.Strength.required
        )
      );
    } else {
      this.solver.addConstraint(
        new kiwi.Constraint(
          variableA,
          kiwi.Operator.Eq,
          variableB,
          kiwi.Strength.required
        )
      );
    }
  }

}
