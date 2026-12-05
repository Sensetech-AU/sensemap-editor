/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import { logger } from '../logging';

import * as Coordinate from './coordinate';
import * as SenseMap from './sense-map';


enum PassageLevel {
  SAME,
  DIFFERENT
}


class RegionBuilder<T extends SenseMap.Region> {

  public readonly region: T;
  public readonly segments: SenseMap.Segment[] = [];
  private firstPoint: Coordinate.Cartesian2DPoint | null = null;
  private lastPoint: Coordinate.Cartesian2DPoint | null = null;

  constructor(region: T) {
    this.region = region;
  }

  startAt(x: number, y: number): RegionBuilder<T> {
    if (this.region.segments.size != 0) {
      throw new Error('Region already has segments');
    };
    this.firstPoint = this.lastPoint = new Coordinate.Cartesian2DPoint(x, y);
    return this;
  }

  wallTo(x: number,
         y: number,
         other?: RegionBuilder<any> | null,
         name?: string): RegionBuilder<T> {
    if (this.lastPoint == null) {
      throw new Error('Builder not started');
    };
    this.append(
      new SenseMap.Wall(
        name || null,
        this.region,
        other?.region || null,
        other != null
          ? SenseMap.Segment.ConnectionType.INTERNAL
          : SenseMap.Segment.ConnectionType.EXTERNAL,
        new Coordinate.Cartesian2DLine(
          this.lastPoint,
          new Coordinate.Cartesian2DPoint(x, y)
        )
      ),
      other || null,
      PassageLevel.SAME
    );
    return this;
  }

  partitionTo(x: number,
              y: number,
              other?: RegionBuilder<any> | null,
              name?: string): RegionBuilder<T> {
    if (this.lastPoint == null) {
      throw new Error('Builder not started');
    };
    this.append(
      new SenseMap.Partition(
        name || null,
        this.region,
        other?.region || null,
        other != null
          ? SenseMap.Segment.ConnectionType.INTERNAL
          : SenseMap.Segment.ConnectionType.EXTERNAL,
        new Coordinate.Cartesian2DLine(
          this.lastPoint,
          new Coordinate.Cartesian2DPoint(x, y)
        )
      ),
      other || null,
      PassageLevel.SAME
    );
    return this;
  }

  passageTo(x: number,
            y: number,
            other?: RegionBuilder<any> | null,
            name?: string | null,
            levels?: PassageLevel | null): RegionBuilder<T> {
    if (this.lastPoint == null) {
      throw new Error('Builder not started');
    };

    if (levels == null) {
      levels = PassageLevel.SAME;
    }

    if (other == null && levels == PassageLevel.DIFFERENT) {
      throw new Error('Other region is null but passage level is different');
    }

    this.append(
      new SenseMap.Passage(
        name || null,
        this.region,
        other?.region || null,
        other != null && levels != PassageLevel.DIFFERENT
          ? SenseMap.Segment.ConnectionType.INTERNAL
          : SenseMap.Segment.ConnectionType.EXTERNAL,
        new Coordinate.Cartesian2DLine(
          this.lastPoint,
          new Coordinate.Cartesian2DPoint(x, y)
        )
      ),
      other || null,
      levels
    );
    return this;
  }

  windowTo(x: number,
           y: number,
           other?: RegionBuilder<any> | null,
           name?: string | null): RegionBuilder<T> {
    if (this.lastPoint == null) {
      throw new Error('Builder not started');
    };
    this.append(
      new SenseMap.Window(
        name || null,
        this.region,
        other?.region || null,
        other != null
          ? SenseMap.Segment.ConnectionType.INTERNAL
          : SenseMap.Segment.ConnectionType.EXTERNAL,
        new Coordinate.Cartesian2DLine(
          this.lastPoint,
          new Coordinate.Cartesian2DPoint(x, y)
        )
      ),
      other || null,
      PassageLevel.SAME
    );
    return this;
  }

  close(): RegionBuilder<T> {
    if (this.firstPoint == null || this.lastPoint == null) {
      throw new Error('Builder not started');
    };
    if (!this.firstPoint.equals(this.lastPoint)) {
      throw new Error(
        `First point ${this.firstPoint} does not match last point ${this.lastPoint}`
      );
    };
    this.region._setSegements(this.segments);
    logger.debug(
      () => `${this}: Closed {this.region} with bounds: ${this.region.bounds}`
    );
    this.lastPoint = null;
    return this;
  }


  append(segment: SenseMap.Segment,
         other: RegionBuilder<T> | null,
         levels: PassageLevel) {
    const existing = this.segmentForLine(segment.line);
    let append: SenseMap.Segment | null = null;
    if (existing == null) {
      logger.debug(() => `${this}: Appending new ${segment}`);
      append = segment;
    } else {
      append = existing;
      logger.debug(() => `${this}: Appending ${existing} instead of ${segment}`);

      this.segments.splice(this.segments.indexOf(append), 1);
      if (append.constructor !== segment.constructor) {
        throw new Error(
          `New segment type ${segment} does not match existing type ${append}`
        );
      }
      if (append.a !== other?.region.id) {
        throw new Error(
          `Existing segment region ${segment.a} does not match other ${other}`
        );
      }
    }

    this.segments.push(append);
    if (other !== null && levels != PassageLevel.DIFFERENT) {
      other.segments.push(segment);
    }
    // use original segment here since if existing it may be reversed
    this.lastPoint = segment.line.b;
    return this;
  }

  private segmentForLine(
    line: Coordinate.Cartesian2DLine
  ): SenseMap.Segment | null {
    const existing = this.segments.filter(s => s.line.equals(line));
    switch (existing.length) {
      case 0:
        return null;

      case 1:
        return existing[0];

      default:
        throw new Error(`${this} contains multiple segments with ${line}`);
    }
  }

  toString(): string {
    return `${this.constructor.name}(name: ${this.region.name})`;
  }

}


export function buildStockSensemaps(): SenseMap.Map[] {
  logger.debug('Building Piper St')

  const living = new RegionBuilder(new SenseMap.Room('Living'));
  const kitchen = new RegionBuilder(new SenseMap.Room('Kitchen'));
  const kitchenCounter = new RegionBuilder(
    new SenseMap.Feature('Kitchen Counter')
  );
  const laundry = new RegionBuilder(new SenseMap.Room('Laundry'));

  const landing = new RegionBuilder(new SenseMap.Room('Landing'));
  const bed = new RegionBuilder(new SenseMap.Room('Bedroom'));
  const study = new RegionBuilder(new SenseMap.Room('Study'));
  const bathroom = new RegionBuilder(new SenseMap.Room('Bathroom'));

  const stairs = new RegionBuilder(new SenseMap.Threshold('Stairs'));

  living
    .startAt(2457, 1443)
    .wallTo(3198, 1443)
    .partitionTo(3198, 1768, kitchen)
    .partitionTo(3264, 1768, kitchen)
    .passageTo(3264, 1942, kitchen)
    .wallTo(3264, 2233)
    .wallTo(2615, 2233)
    .wallTo(2615, 2067)
    .passageTo(2457, 2067, stairs, 'Stairs Up', PassageLevel.DIFFERENT)
    .passageTo(2457, 1914, null, 'Front Door')
    .windowTo(2457, 1443)
    .close();

  kitchen
    .startAt(3198, 1443)
    .wallTo(3574, 1443)
    .wallTo(3574, 1509)
    .windowTo(3574, 1768)
    .wallTo(3574, 1942)
    .wallTo(3419, 1942)
    .passageTo(3302, 1942, laundry)
    .wallTo(3264, 1942)
    .passageTo(3264, 1768, living)
    .partitionTo(3198, 1768, living)
    .partitionTo(3198, 1443, living)
    .close();

  kitchenCounter
    .startAt(3198, 1443)
    .partitionTo(3574, 1443)
    .partitionTo(3574, 1768)
    .partitionTo(3574, 1800)
    .partitionTo(3457, 1800)
    .partitionTo(3457, 1558)
    .partitionTo(3311, 1558)
    .partitionTo(3311, 1768)
    .partitionTo(3198, 1768)
    .partitionTo(3198, 1443)
    .close()

  kitchen.region.appendFeature(kitchenCounter.region);

  laundry
    .startAt(3264, 1942)
    .wallTo(3302, 1942, kitchen)
    .passageTo(3419, 1942, kitchen)
    .wallTo(3574, 1942, kitchen)
    .wallTo(3574, 1969)
    .passageTo(3574, 2081, null, 'Back Door')
    .windowTo(3574, 2178)
    .wallTo(3574, 2233)
    .wallTo(3264, 2233)
    .wallTo(3264, 1942, living)
    .close()

  landing
    .startAt(3184, 492)
    .wallTo(3228, 492, study)
    .passageTo(3357, 492, study)
    .wallTo(3398, 492, study)
    .wallTo(3398, 647, bathroom)
    .passageTo(3398, 761, bathroom)
    .wallTo(3398, 831, bathroom)
    .wallTo(3184, 831)
    .passageTo(3184, 656, stairs, 'Stairs Down', PassageLevel.DIFFERENT)
    .wallTo(3184, 641, bed)
    .passageTo(3184, 511, bed)
    .wallTo(3184, 492, bed)
    .close()

  bed
    .startAt(2600, 39)
    .wallTo(3184, 39)
    .wallTo(3184, 492, landing)
    .wallTo(3184, 511, landing)
    .passageTo(3184, 641, landing)
    .wallTo(3184, 656, landing)
    .wallTo(2600, 656)
    .wallTo(2600, 609)
    .windowTo(2600, 89)
    .wallTo(2600, 39)
    .close()

  study
    .startAt(3184, 39)
    .wallTo(3719, 39)
    .wallTo(3719, 123)
    .windowTo(3719, 414)
    .wallTo(3719, 492)
    .wallTo(3398, 492, bathroom)
    .wallTo(3357, 492, landing)
    .passageTo(3228, 492, landing)
    .wallTo(3184, 492, landing)
    .wallTo(3184, 39, bed)
    .close()

  bathroom
    .startAt(3398, 492)
    .wallTo(3719, 492, study)
    .wallTo(3719, 546)
    .windowTo(3719, 776)
    .wallTo(3719, 831)
    .wallTo(3398, 831)
    .wallTo(3398, 761, landing)
    .passageTo(3398, 647, landing)
    .wallTo(3398, 492, landing)
    .close()

  stairs
    .startAt(2600, 656)
    .passageTo(2758, 656, living, living.region.name, PassageLevel.DIFFERENT)
    .wallTo(3184, 656)
    .passageTo(3184, 831, landing, landing.region.name, PassageLevel.DIFFERENT)
    .wallTo(2600, 831)
    .wallTo(2600, 656)
    .close()


  const ground = new SenseMap.Level('Ground',);
  ground.appendRoom(living.region);
  ground.appendRoom(kitchen.region);
  ground.appendRoom(laundry.region);
  ground.appendThreshold(stairs.region);
  const groundEntrance = living.segments.find(s => s.name == 'Front Door')
  if (groundEntrance === undefined) {
    throw new Error('Could not find ground entrance')
  }
  ground.updatePrimaryEntrance(groundEntrance);
  logger.debug(() => `${ground} bounds: ${ground.bounds}`);

  const upper = new SenseMap.Level('Upper');
  upper.appendRoom(landing.region);
  upper.appendRoom(bed.region);
  upper.appendRoom(study.region);
  upper.appendRoom(bathroom.region);
  upper.appendThreshold(stairs.region);
  const upperEntrance = landing.segments.find(s => s.name == 'Stairs Down')
  if (upperEntrance === undefined) {
    throw new Error('Could not find upper entrance')
  }
  upper.updatePrimaryEntrance(upperEntrance);
  logger.debug(() => `${upper} bounds: ${upper.bounds}`);

  const piperStreet = new SenseMap.Map(
    'Piper Street',
    ground
  );
  piperStreet.appendLevelAbove(upper, stairs.region);

  piperStreet.normalise();

  return [
    piperStreet
  ];
}
