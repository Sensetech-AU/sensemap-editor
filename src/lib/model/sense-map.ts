/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as geometric from 'geometric';

import * as Base from './base';
import * as DeviceMap from './device-map';
import * as Coordinate from './coordinate';
import * as Json from '../json';
import { logger } from '../logging';
import { UUID } from '../uuid';


/**
 * Represents areas and objects present inside a walled structure.
 *
 * A SenseMap is comprised of a number of levels that stack
 * vertically, but that may overlap both horizontally and vertically,
 * partly, or not at all. Levels are connected by stairs, ramps
 * escalators, or lifts. A {@link Level} contains rooms, walls and so
 * on.
 *
 * The coordinate space for objects in a SenseMap is measured in
 * relative "pips", where a 1 pip should equal to 1 metre, but may
 * not, since absolute physical measurements (for example, in metres)
 * for walls and objects may not exist. The absolute size of a pip
 * will be estimated based on door width - typically 820mm in
 * Australia, or can be manually set.
 *
 * The origin of a Sense map is `(0, 0)` in the bottom left corner of
 * the map, and extends in the positive direction towards the top
 * right. Likewise, absolute orientation towards true north may not be
 * known, instead the map is maintained rotated so as to always be in
 * portrait mode, such that its `y` dimension is always equal to or
 * larger than the largest `x` dimension.
 *
 * A map has a primary level (usuallu "ground") and a primary
 * entrance, typically the main, public entrance. If the latitude and
 * longitude coordinates of the map is known, it should (but may not
 * be) the location of the centre of the primary entrance.
 */
export class Map extends Base.Entity {

  /**
   * Ordered list of levels, from lowest to highest, in the map.
   */
  public get levels(): Level[] {
    return [...this._levels];
  }
  private _levels: Level[];

  /**
   * Primary entrance level, typically the ground floor.
   */
  public get primaryLevel(): Level {
    return this._primaryLevel;
  }
  private _primaryLevel: Level;

  /**
   * Location of the map's primary floor's primary entrance.
   */
  public get primaryEntranceLocation(): Coordinate.Geographic | null {
    return this._primaryEntranceLocation ? [...this._primaryEntranceLocation] : null;
  }
  private _primaryEntranceLocation: Coordinate.Geographic | null = null;

  /**
   * Geo-coded location of the map's address.
   */
  public get geocodedLocation(): Coordinate.Geographic | null {
    return this._geocodedLocation ? [...this._geocodedLocation] : null;
  }
  private _geocodedLocation: Coordinate.Geographic | null = null;

  /**
   * The bounds of the map, as defined by its levels.
   */
  get bounds(): Coordinate.Cartesian2DRectangle {
    return Coordinate.Cartesian2DRectangle.boundsOf(
      this._levels.map(l => l.bounds)
    );
  }

  /**
   * Returns the size of one pip, absolute or estimated.
   *
   * If not null, this value is the physical scale in meters such that
   * the physical value of any relative coordinate value can be found
   * by multiplying it by this value.
   */
  public get pipLengthInMetres(): number | null {
    return this._absolutePipLength || this._estimatedPipLength;
  }

  /**
   * Returns the absolute size of a pip, if known.
   */
  public get absolutePipLength(): number | null {
    return this._absolutePipLength;
  }
  private _absolutePipLength: number | null = null;

  /**
   * Returns the estimated size of a pip.
   */
  public get estimatedPipLength(): number | null {
    return this._estimatedPipLength;
  }
  private _estimatedPipLength: number | null = 1.0;


  constructor(name: string, primaryLevel: Level) {
    super(name);
    this._primaryLevel = primaryLevel;
    this._levels = [primaryLevel];
  }

  /**
   * Appends a level to the map above the current top-most level.
   *
   * @returns `true` if append was translated to connect to the top
   * level, else `false`
   * @param append - level to be appended
   * @param via - threshold that connects the current top-most level
   * to the one being appended
   */
  appendLevelAbove(append: Level, via: Threshold): boolean {
    logger.debug(`${this}: appending ${append} via ${via}`);
    if (this._levels.includes(append)) {
      throw new Error(`Level ${append} already exists in map`);
    }
    const top = this._levels[this._levels.length - 1];

    logger.trace(`Top level bounds: ${top.bounds}`);
    logger.trace(`New level bounds: ${append.bounds}`);

    // Different levels may be in a different coordinate space, so
    // work out where they connect using `via` and translate the
    // appended level into the same space a the existing one.

    // The threshold should have exactly two passages (XXX remove this
    // limitation) that have external connections, the geometric
    // distance between these gives the translation.
    const externalPassages = [...via.segments].filter(s => (
      s.connection == Segment.ConnectionType.EXTERNAL &&
        s instanceof Passage
    ));
    if (externalPassages.length != 2) {
      throw new Error(
        `Threshold ${via} has ${externalPassages.length} external passages, should be 2`
      );
    }

    function externalPassageTo(level: Level): Passage {
      for (const passage of externalPassages) {
        if (level.hasRoom(passage.a)) {
          return passage;
        }
        if (passage.b != null && level.hasRoom(passage.b)) {
          return passage;
        }
      }
      throw new Error(`No external connection to ${level} found in ${via}`);
    }

    const viaPassageToTop = externalPassageTo(top);
    const viaPassageToNew = externalPassageTo(append);
    logger.trace(`viaPassageToTop: ${viaPassageToTop}`);
    logger.trace(`viaPassageToNew: ${viaPassageToNew}`);
    if (viaPassageToTop == viaPassageToNew) {
      throw new Error(
        `External passage to top and new cannot be the same: ${viaPassageToNew}`
      );
    }

    function externalPassageFrom(level: Level): Passage {
      for (const segment of level.segments) {
        if (segment.connection == Segment.ConnectionType.EXTERNAL &&
            segment instanceof Passage &&
            (segment.a == via.id || segment.b == via.id)) {
          return segment;
        }
      }
      throw new Error(`No passage found from ${level} to ${via}`);
    }

    const topPassageToVia = externalPassageFrom(top);
    const newPassageToVia = externalPassageFrom(append);
    logger.trace(`topPassageToVia: ${topPassageToVia}`);
    logger.trace(`newPassageToVia: ${newPassageToVia}`);

    const passageAlignsWithTop = viaPassageToTop.line.equals(
      topPassageToVia.line
    );
    const passageAlignsWithNew = viaPassageToNew.line.equals(
      newPassageToVia.line
    );

    let translated = false;
    if (passageAlignsWithTop != passageAlignsWithNew) {
      logger.debug(`Translating ${append} when appending to map`);
      translated = true;
      // one of the passage sets does not align with the other, so
      // need to translate new level
      let fixedLine: Coordinate.Cartesian2DLine | null = null;
      let translatedLine: Coordinate.Cartesian2DLine | null = null;
      if (passageAlignsWithTop) {
        fixedLine = viaPassageToNew.line;
        translatedLine = newPassageToVia.line;
      } else {
        fixedLine = viaPassageToTop.line;
        translatedLine = topPassageToVia.line;
      }
      logger.trace(` -> Fixed line: ${fixedLine}, bounds: ${fixedLine.bounds}`);
      logger.trace(` -> Translated line: ${translatedLine}, bounds: ${translatedLine.bounds}`);

      const tX = translatedLine.bounds.origin.x - fixedLine.bounds.origin.x;
      const tY = translatedLine.bounds.origin.y - fixedLine.bounds.origin.y;
      append._translate(tX, tY);

      logger.trace(`Top level bounds: ${top.bounds}`);
      logger.trace(`New level bounds: ${append.bounds}`);
    } else if (!passageAlignsWithTop && !passageAlignsWithNew) {
      throw new Error(`${via} passages do not align with ${top} or ${append}`);
    } else {
      logger.debug(`Did not need to translate ${append} when appending to map`);
    }

    if (viaPassageToTop != topPassageToVia) {
      via._replaceWith(viaPassageToTop, topPassageToVia);
    }
    if (viaPassageToNew != newPassageToVia) {
      via._replaceWith(viaPassageToNew, newPassageToVia);
    }

    this._levels.push(append);

    return translated;
  }

  /**
   * Normalises data in the map.
   */
  normalise() {
    // Ensure usual device map orientation of the primary entrance being up

    const primaryEntrance = this.primaryLevel.primaryEntrance;
    const entranceRoom = this.primaryLevel.primaryRoom;
    if (!entranceRoom.segments.has(primaryEntrance)) {
      throw new Error(`{this} ${entranceRoom} does not contain ${primaryEntrance}`);
    }

    const roomToLeft = primaryEntrance.line.isLeftOf(entranceRoom.centroid);
    const entranceAngle = primaryEntrance.line.angleFromHorizontal;
    const rotationAngle = roomToLeft ? 0 - entranceAngle : 180 - entranceAngle;
    this._rotate(rotationAngle);

    // Translate so that the map's bound's origin is (0, 0)
    const bounds = this.bounds;
    logger.debug(`${this}: rotated bounds: ${bounds}`);
    for (const level of this._levels) {
      logger.trace(`${level}: existing bounds: ${level.bounds}`);
      level._translate(-bounds.origin.x, -bounds.origin.y);
      logger.trace(`${level}: new bounds: ${level.bounds}`);
    }

    // Estimate length of a pip in meters
    // XXX TODO

    // Other things
  }

  _rotate(degrees: number) {
    // Thresholds and are shared between levels, so keep track of those
    // that have been rotated must be handled such that they are
    // rotated multiple times.
    const rotatedThresholds = new Set();

    for (const level of this._levels) {
      level._rotate(degrees)

      for (const threshold of level.thresholds) {
        if (!rotatedThresholds.has(threshold)) {
          rotatedThresholds.add(threshold);
          // Likewise, threshold segments may be shared with a level,
          // only rotate those that do not have region opposite, since
          // that should belong to a room
          for (const segement of threshold.segments) {
            if (segement.oppositeTo(threshold) == null) {
              segement.rotate(degrees);
            }
          }
        }
      }
    }
  }

  toString(): string {
    return `${this.constructor.name}(name: ${this.name})`;
  }

}


/**
 * A named area on a Sensemap containing a number of segments.
 *
 * Regions are abstract entities that are given physical dimensions by
 * the segments they contain.
 *
 * Regions define nodes in an undirected graph, where the segments are
 * edges.
 */
export abstract class Region extends Base.Entity {

  /**
   * Set of the region's segments.
   */
  public get segments(): Set<Segment> {
    return new Set(this._segments);
  }
  protected _segments: Set<Segment>;

  /**
   * The bounds of the region, as defined by its segments.
   */
  get bounds(): Coordinate.Cartesian2DRectangle {
    return Coordinate.Cartesian2DLine.boundsOf(
      [...this._segments].map(s => s.line)
    );
  }

  /**
   * Returns a closed set of points contained by this segments in region.
   */
  points(): Coordinate.Cartesian2DPoint[] {
    // XXX this whole thing works, but is O(n^2) inefficient

    const lines = new Set(this._segments.entries().map(([s, ]) => s.line));
    const initialLine = lines[Symbol.iterator]().next().value;
    if (initialLine === undefined) {
      throw new Error(`${this} has no segments`);
    }
    lines.delete(initialLine);

    const points: Coordinate.Cartesian2DPoint[] = [
      initialLine.a, initialLine.b
    ];

    let lastPoint = points[points.length - 1];
    while (lines.size > 0) {
      const nextLine = lines[Symbol.iterator]().find(
        (l) => l.contains(lastPoint)
      );
      if (nextLine === undefined) {
        throw new Error(
          `Cannot find segment for ${lastPoint} in ${[...this._segments]}`
        );
      }

      lastPoint = nextLine.oppositeOf(lastPoint);
      points.push(lastPoint);
      lines.delete(nextLine);
    }

    if (!points[0].equals(points[points.length -1])) {
      throw new Error(`${this} points did not close: ${points}`);
    }
    return points;
  }

  /**
   * Set of the region's features.
   */
  public get features(): Set<Feature> {
    return new Set(this._features);
  }
  protected _features: Set<Feature> = new Set();

  /**
   * A device map generated for this region.
   */
  public deviceMap: DeviceMap.Map | null = null;


  constructor(name: string | null, segments: Set<Segment>) {
    super(name);
    this._segments = segments;
  }

  toString(): string {
    return `${this.constructor.name}(name: ${this.name})`;
  }

  public appendFeature(feature: Feature) {
    if (this._features.has(feature)) {
      throw new Error(`${this} already has feature ${feature}`);
    }
    this._features.add(feature);
  }

  segmentForLine(line: Coordinate.Cartesian2DLine): Segment | null {
    const existing = [...this.segments].filter(s => s.line.equals(line));
    switch (existing.length) {
      case 0:
        return null;

      case 1:
        return existing[0];

      default:
        throw new Error(`${this} contains multiple segments with ${line}`);
    }
  }

  _setSegements(segments: Segment[]) {
    logger.debug(() => `${this}: setting segments...`);
    if (segments.length == 0) {
      throw new Error('Segment list must not be empty');
    }

    const firstSegment = segments[0];
    const lastSegment = segments[segments.length - 1];
    const firstPoint = (
      firstSegment.line.a.equals(lastSegment.line.b) ||
        firstSegment.line.a.equals(lastSegment.line.a)
    ) ? firstSegment.line.a : firstSegment.line.b;

    let lastPoint = firstPoint;
    logger.debug(`First point: ${firstPoint}`);
    for (const segment of segments) {
      logger.debug(`Checking: ${segment}...`);
      if (segment.line.a.equals(lastPoint)) {
        lastPoint = segment.line.b;
      } else if (segment.line.b.equals(lastPoint)) {
        lastPoint = segment.line.a;
      } else {
        throw new Error(
          `Segment ${segment} does not contain last point ${lastPoint}`
        );
      }
      logger.debug(`Next point: ${lastPoint}`);
    }
    if (!firstPoint.equals(lastPoint)) {
      throw new Error(
        `Last point ${lastPoint} does not equal first point ${firstPoint}`
      );

    }
    this._segments = new Set(segments);
  }

}


/**
 * Defines the nature of how a segment's two regions are connected.
 */
const ConnectionTypeEnum = {
  INTERNAL: 0,
  EXTERNAL: 1
};
Object.freeze(ConnectionTypeEnum);

export type ConnectionType = (
  typeof ConnectionTypeEnum
)[keyof typeof ConnectionTypeEnum];


/**
 * A representation of part of a region's physical boundary.
 *
 * A segment is a line or a curve that defines in part at least one,
 * and often two adjoining regions. An outside wall for example will
 * defines part of a single room, however an internal wall defines
 * defines parts of two rooms.
 *
 * Segments define the edges in an undirected graph, where regions are
 * the node.
 */
export abstract class Segment extends Base.Entity {

  static ConnectionType = ConnectionTypeEnum;

  // XXX would like to store actual references to the regions `a` and
  // `b` here instead of their ids, but that creates a loop in the
  // object graph that is too much work to retrieve from storage
  // without a fully-featured ORM layer

  /** Identifier of a region this segment forms the boundary of. */
  readonly a: UUID;

  /** Identifier of another region this segment forms the boundary of, if any. */
  readonly b: UUID | null;

  /** Type of connection between region `a` to `b` */
  readonly connection: ConnectionType;

  get line() {
    return this._line;
  }
  private _line: Coordinate.Cartesian2DLine;

  constructor(name: string | null,
              a: Region,
              b: Region | null,
              connection: ConnectionType,
              line: Coordinate.Cartesian2DLine) {
    super(name);
    if (a === b) {
      throw new Error(`Segment regions not distinct: ${a}`);
    }
    if (b === null && connection == ConnectionTypeEnum.INTERNAL) {
      throw new Error('Segment has internal connection but no "b" region');
    }
    this.a = a.id;
    this.b = b?.id || null;
    this.connection = connection;
    this._line = line;
  }

  /**
   * Returns the segment region that is on the other side of the one given.
   */
  oppositeTo(region: Region): UUID | null {
    if (region.id == this.a) {
      return this.b;
    }
    if (region.id == this.b) {
      return this.a;
    }
    throw new Error(`${this} does not contain ${region}`);
  }

  translate(x: number, y: number) {
    this._line = new Coordinate.Cartesian2DLine(
      new Coordinate.Cartesian2DPoint(
        this._line.a.x + x,
        this._line.a.y + y
      ),
      new Coordinate.Cartesian2DPoint(
        this._line.b.x + x,
        this._line.b.y + y
      )
    );
  }

  rotate(degrees: number) {
    this._line = this._line.rotate(degrees);
  }

  toString(): string {
    return `${this.constructor.name}(name: ${this.name}, line: ${this.line}, a: ${this.a}, b: ${this.b})`;
  }

}


/**
 * A level in a Sensemap, containing rooms and segments.
 *
 * Rooms in a level are abstract entities that form a topology, an
 * undirected graph where if two rooms are connected, a person can
 * normally move from one room to another.
 *
 * Segments in a level are idealised physical and abstract boundaries,
 * widthless lines or curve that nevertheless define a physical
 * area. Walls are represented as physical, non-traversable segments
 * that exist in the level, but also as part of one or two
 * rooms. Connections between rooms are abstract Passages, that may
 * have a physical door (or not), a doorway, or simply an absense of a
 * wall.
 */
export class Level extends Region {

  /**
   * List of the level's rooms, ordered by distance from primary entrance.
   *
   * This list is a partial ordering measured by their topological
   * distance from the level's main entrance. The first room is by
   * definition the room that contains the level's main entrance.
   */
  public get rooms(): Room[] {
    return [...this._rooms];
  }
  private _rooms: Room[] = [];

  /**
   * First element of {@link Level.rooms}.
   */
  public get primaryRoom(): Room {
    if (this._rooms.length == 0) {
      throw new Error(`${this} has no rooms`);
    }
    return this._rooms[0];
  }

  /**
   * Public, main or usual passage used to enter this level.
   *
   * For ground floor levels, this would be the main entrance to the
   * building. For uppper or lower levels, this would be the entrance
   * that connects to the main threshold that provides access to the
   * floor.
   */
  public get primaryEntrance(): Passage {
    if (this._primaryEntrance == null) {
      throw new Error(`${this} has no primary entrance`);
    }
    return this._primaryEntrance;
  }
  private _primaryEntrance: Passage | null = null;

  /**
   * Thresholds connected to this level.
   *
   * This list is a partial ordering measured by their topological
   * distance from the level's main entrance. The first room is by
   * definition the room that contains the level's main entrance.
   */
  public get thresholds(): Set<Threshold> {
    return new Set(this._thresholds);
  }
  private _thresholds: Set<Threshold> = new Set();

  /**
   * The bounds of the region, as defined by its segments.
   */
  public get bounds(): Coordinate.Cartesian2DRectangle {
    return Coordinate.Cartesian2DLine.boundsOf(
      [...this._segments].map(s => s.line)
    );
  }

  public constructor(name: string | null) {
    super(name, new Set());
  }

  /**
   * Determines if this level as a room with the given identifier.
   *
   * @return `true` if found, else `false`
   * @param id - unique identifier of the desired room
   */
  public hasRoom(id: UUID): boolean {
    return (this.getRoom(id) !== undefined);
  }

  /**
   * Finds room with the given identifier in this level.
   *
   * @return `true` if found, else `false`
   * @param id - unique identifier of the desired room
   */
  public getRoom(id: UUID): Room | undefined {
    return this._rooms.find(r => r.id == id);
  }

  /**
   * Adds a room to this level.
   *
   * @param room - a room to add, that does not already exist on the
   * level
   */
  public appendRoom(room: Room): void {
    logger.debug(() => `${this}: Appending room ${room}`);
    if (this._rooms.includes(room)) {
      throw new Error(`${this} already contains ${room}`);
    }
    this._rooms.push(room);
    for (const segment of room.segments) {
      this._segments.add(segment);
    }
  }

  /**
   * Adds a threshold to this level
   *
   * @param threshold - a threshold to add, that does not already
   * exist on the level
   */
  public appendThreshold(threshold: Threshold): void {
    logger.debug(() => `${this}: Appending threshold ${threshold}`);
    if (this._thresholds.has(threshold)) {
      throw new Error(`${this} already contains ${threshold}`);
    }
    this._thresholds.add(threshold);
  }

  /**
   * Determines the minimum distance between two rooms, in number of rooms.
   *
   * @returns minimum number of rooms that must be traversed to move
   * between the two given rooms
   * @param from - starting room
   * @param to - destination room
   */
  minimumDistanceBetween(from: Region, to: Region): number {
    logger.debug(() => `${this} finding distance from ${from} to ${to}`);
    let distance: number | undefined = 0;

    if (from !== to) {
      const allDistances: globalThis.Map<Region, number> = new globalThis.Map();

      const descend = (a: Region, depth: number): boolean => {
        allDistances.set(a, depth);

        const passages = [...a.segments].filter(s => s instanceof Passage);

        // breadth first search since we're looking for the minimum
        const found = passages.find(
          segment => segment.a == a.id ? segment.b == to.id : segment.a == to.id
        );
        if (found !== undefined) {
          allDistances.set(to, depth + 1);
          return true;
        }

        // not found directly adjacent, so descend
        for (const segment of passages) {
          const adjacentId = segment.a == a.id ? segment.b : segment.a;
          if (adjacentId != null) {
            const adjacentRoom = this.getRoom(adjacentId);
            if (adjacentRoom !== undefined &&
              !allDistances.has(adjacentRoom) &&
              descend(adjacentRoom, depth + 1)) {
              return true;
            }
          }
        }

        return false;
      };

      descend(from, 0);
      distance = allDistances.get(to);
    }

    if (distance === undefined) {
      throw new Error(`${this} found no path from ${from} to ${to}`);
    }
    return distance;
  }

  /**
   * Set the primary entrance for this level, re-ordering rooms accordingly.
   *
   * @param entrance - new primary entrance, must be an external
   * entrance and have exactly one region connected to it that is a
   * room on this level.
   */
  public updatePrimaryEntrance(entrance: Passage): void {
    logger.debug(() => `${this}: Setting primary entrance to ${entrance}`);
    if (entrance.connection != Segment.ConnectionType.EXTERNAL) {
      throw new Error(`Entrance ${entrance} is not external`);
    }

    const roomA = this.getRoom(entrance.a);
    const roomB = entrance.b != null ? this.getRoom(entrance.b) : undefined;
    if (roomA !== undefined && roomB !== undefined) {
      throw new Error(`${entrance} is connected to two rooms in ${this}`);
    }

    const primaryRoom = roomA || roomB || null;
    if (primaryRoom == null) {
      throw new Error(`${entrance} is not connected to any rooms in ${this}`);
    }

    const roomDistances: [Room, number][] = this._rooms.map(
      room => [room, this.minimumDistanceBetween(primaryRoom, room)]
    );
    const updatedRooms = roomDistances.toSorted(
      ([_rA, dA], [_rB, dB]) => dA - dB
    ).map(
      ([room, _]) => room
    );

    if (updatedRooms[0] != primaryRoom) {
      throw new Error(`${primaryRoom} is not closest to entrance ${entrance}`);
    }

    this._primaryEntrance = entrance;
    this._rooms = updatedRooms;
  }

  _translate(x: number, y: number) {
    logger.debug(() => `${this}: Translating by (${x},${y})`);
    for (const segment of this._segments) {
      segment.translate(x, y);
    }
    for (const feature of this._features) {
      feature._translate(x, y);
    }
    for (const room of this._rooms) {
      room._translate(x, y);
    }
  }

  _rotate(degrees: number) {
    logger.debug(() => `${this}: rotating by ${degrees}°`);
    for (const segment of this._segments) {
      segment.rotate(degrees)
    }
    for (const feature of this._features) {
      feature._rotate(degrees);
    }
    for (const room of this._rooms) {
      room._rotate(degrees);
    }
  }

}


/**
 * A room in a Sensemap level.
 *
 * Being a region, a room has a set of segments that defines its
 * boundary but these are shared with the level that this room is part
 * of, so that two adjoining rooms use the same segment(s) for their
 * common boundary.
 */
export class Room extends Region {

  get centroid(): Coordinate.Cartesian2DPoint {
    const centroid = geometric.polygonCentroid(
      this.points().map(p => p.toArray())
    )
    if (centroid.length == 0) {
      throw new Error(`${this} has no centroid`);
    }
    return new Coordinate.Cartesian2DPoint(
      centroid[0], centroid[1]
    );
  }

  constructor(name: string | null) {
    super(name, new Set());
  }

  _translate(x: number, y: number) {
    // Since segments are shared with the level and that is
    // transforming those already, only need to rotate features here
    logger.debug(() => `${this}: Translating by (${x},${y})`);
    for (const feature of this._features) {
      feature._translate(x, y);
    }
  }

  _rotate(degrees: number) {
    // Since segments are shared with the level and that is
    // transforming those already, only need to rotate features here
    logger.debug(() => `${this}: rotating by ${degrees}°`);
    for (const feature of this._features) {
      feature._rotate(degrees)
    }
  }

}


/**
 * A threshold between two Sensemap levels, such as stairs or lifts.
 *
 * Thresholds connect two levels, and so exist in both but wholly in neither.
 *
 * Being a region, a threshold has a set of segments that defines its
 * boundary but these are shared in part with both levels that the
 * threshold connects - the common boundary segments for each level,
 * and also include non-shared segments that define the remainder of
 * the threshold's shape.
 */
export class Threshold extends Region {

  constructor(name: string | null) {
    super(name, new Set());
  }

  _replaceWith(existing: Passage, replacement: Passage) {
    this._segments.delete(existing);
    this._segments.add(replacement);
  }

}


/**
 * A discrete physical object on a map.
 *
 * Examples include beds, toilets, counter tops, fridges, washing machines.
 *
 * Being a region, a feature has a set of segments that defines its
 * boundary. Unlike however for both rooms and thresholds, a feature's
 * segments are stand-alone and not shared with the level.
 */
export class Feature extends Region {

  // XXX TODO: Should the feature's coordinate space be absolute (as
  // it currently is) or relative to the level's origin?

  constructor(name: string | null) {
    super(name, new Set());
  }

  _translate(x: number, y: number) {
    logger.debug(() => `${this}: Translating by (${x},${y})`);
    for (const segment of this._segments) {
      segment.translate(x, y);
    }
  }

  _rotate(degrees: number) {
    logger.debug(() => `${this}: rotating by ${degrees}°`);
    for (const segment of this._segments) {
      segment.rotate(degrees)
    }
  }

}


/**
 * A physical boundary between two regions that cannot normally be traversed.
 */
export abstract class Barrier extends Segment {

}


/**
 * A completely filled, floor-to-ceiling wall.
 */
export class Wall extends Barrier {

}


/**
 * A partially open barrier.
 *
 * Examples include low or half-height walls, the edges of a counter
 * top that sits on a border between regions, or an un-glazed window
 * between to rooms.
 */
export class Partition extends Barrier {

}


/**
 * A glazed window that acts as a barrier.
 */
export class Window extends Barrier {

}


/**
 * An abstract boundary between two regions, usually able to be traversed.
 */
export class Passage extends Segment {

}


//
// Storage adaptors
//

class MapAdaptor extends Base.EntityStorageAdaptor<Map> {

  constructor() {
    super('Model.SenseMap.Map', Map);
  }

  override marshalProperties(instance: Map): Json.Object {
    return {
      ...super.marshalProperties(instance),
      levels: [...instance.levels].map(
        l => Base.StorageAdaptor.adaptorForClass(Level).marshalInstance(l)
      ),
      primaryLevel: instance.primaryLevel.id,
      primaryEntranceLocation: instance.primaryEntranceLocation as Json.Value,
      geocodedLocation: instance.geocodedLocation as Json.Value,
      absolutePipLength: instance.absolutePipLength,
      estimatedPipLength: instance.estimatedPipLength
    };
  }

  override unmarshalProperties(data: Json.Object): Base.AttrObject {
    const levels = (data.levels as Json.Object[]).map(
      l => Base.StorageAdaptor.adaptorForClass(Level).unmarshalData(l)
    );
    return {
      ...super.unmarshalProperties(data),
      _levels: levels,
      _primaryLevel: levels.find(l => l.id == data.primaryLevel),
      _primaryEntranceLocation: data.primaryEntranceLocation,
      _geocodedLocation: data.geocodedLocation as Json.Value,
      _absolutePipLength: data.absolutePipLength,
      _estimatedPipLength: data.estimatedPipLength,
    };

  }

}

Base.StorageAdaptor.registerAdaptor(
  Map, new MapAdaptor()
);


abstract class RegionAdaptor<R extends Region>
  extends Base.EntityStorageAdaptor<R> {

  constructor(name: string, regionType: Base.Type<R>) {
    super(name, regionType);
  }

  override marshalProperties(instance: R): Json.Object {
    return {
      ...super.marshalProperties(instance),
      segments: [...instance.segments].map(
        segment => Base.StorageAdaptor.adaptorForClass(
          segment.constructor as Base.Type<Segment>
        ).marshalInstance(segment)
      ),
      features: [...instance.features].map(
        feature => Base.StorageAdaptor.adaptorForClass(
          feature.constructor as Base.Type<Feature>
        ).marshalInstance(feature)
      ),
      deviceMap: instance.deviceMap != null
        ? Base.StorageAdaptor.adaptorForClass(
          DeviceMap.Map
        ).marshalInstance(instance.deviceMap)
        : null
    };
  }

  override unmarshalProperties(data: Json.Object): Base.AttrObject {
    const segments = data.segments as Json.Object[];
    const features = data.features as Json.Object[] || [];
    const deviceMap = data.deviceMap as Json.Object | null;
    return {
      ...super.unmarshalProperties(data),
      _segments: new Set(
        segments.map(
          segment => Base.ClassStorageAdaptor.adaptorForData(
            segment
          ).unmarshalData(segment)
        )
      ),
      _features: new Set(
        (features as Json.Object[] || []).map(
          feature => Base.ClassStorageAdaptor.adaptorForData(
            feature
          ).unmarshalData(feature)
        )
      ),
      deviceMap: deviceMap
        ? Base.ClassStorageAdaptor.adaptorForData(
          deviceMap
        ).unmarshalData(deviceMap)
        : null
    };
  }

}


class LevelAdaptor extends RegionAdaptor<Level> {

  constructor() {
    super('Model.SenseMap.Level', Level);
  }

  override marshalProperties(instance: Level): Json.Object {
    return {
      ...super.marshalProperties(instance),
      rooms: [...instance.rooms].map(
        room => Base.StorageAdaptor.adaptorForClass(
          room.constructor as Base.Type<Room>
        ).marshalInstance(room)
      )
    };
  }

  override unmarshalProperties(data: Json.Object): Base.AttrObject {
    return {
      ...super.unmarshalProperties(data),
      _rooms: (data.rooms as Json.Object[]).map(
        room => Base.ClassStorageAdaptor.adaptorForData(
          room
        ).unmarshalData(room)
      )
    };

  }

}

class RoomAdaptor extends RegionAdaptor<Room> {

  constructor() {
    super('Model.SenseMap.Room', Room);
  }

}

class ThresholdAdaptor extends RegionAdaptor<Threshold> {

  constructor() {
    super('Model.SenseMap.Threshold', Threshold);
  }

}

class FeatureAdaptor extends RegionAdaptor<Feature> {

  constructor() {
    super('Model.SenseMap.Feature', Feature);
  }

}

Base.StorageAdaptor.registerAdaptor(Level, new LevelAdaptor());
Base.StorageAdaptor.registerAdaptor(Room, new RoomAdaptor());
Base.StorageAdaptor.registerAdaptor(Threshold, new ThresholdAdaptor());
Base.StorageAdaptor.registerAdaptor(Feature, new FeatureAdaptor());


class SegmentAdaptor<R extends Segment> extends Base.EntityStorageAdaptor<R> {

  constructor(name: string, segmentType: Base.Type<R>) {
    super(name, segmentType);
  }

  override marshalProperties(instance: R): Json.Object {
    const line = instance.line;
    return {
      ...super.marshalProperties(instance),
      a: instance.a,
      b: instance.b,
      connection: instance.connection,
      line: {
        a: { x: line.a.x, y: line.a.y },
        b: { x: line.b.x, y: line.b.y },
      }
    };
  }

  override unmarshalProperties(data: Json.Object): Base.AttrObject {
    const line = data.line as Json.Object;
    const lineA = line.a as Json.Object;
    const lineB = line.b as Json.Object;
    return {
      ...super.unmarshalProperties(data),
      a: data.a,
      b: data.b,
      connection: data.connection as ConnectionType,
      _line: new Coordinate.Cartesian2DLine(
        new Coordinate.Cartesian2DPoint(
          lineA.x as number,
          lineA.y as number
        ),
        new Coordinate.Cartesian2DPoint(
          lineB.x as number,
          lineB.y as number
        ),
      )
    };
  }

}

class WallAdaptor extends SegmentAdaptor<Wall> {

  constructor() {
    super('Model.SenseMap.Wall', Wall);
  }

}

class PartitionAdaptor extends SegmentAdaptor<Partition> {

  constructor() {
    super('Model.SenseMap.Partition', Partition);
  }

}

class WindowAdaptor extends SegmentAdaptor<Window> {

  constructor() {
    super('Model.SenseMap.Window', Window);
  }

}

class PassageAdaptor extends SegmentAdaptor<Passage> {

  constructor() {
    super('Model.SenseMap.Passage', Passage);
  }

}

Base.StorageAdaptor.registerAdaptor(Wall, new WallAdaptor());
Base.StorageAdaptor.registerAdaptor(Partition, new PartitionAdaptor());
Base.StorageAdaptor.registerAdaptor(Window, new WindowAdaptor());
Base.StorageAdaptor.registerAdaptor(Passage, new PassageAdaptor());
