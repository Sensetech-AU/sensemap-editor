/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as geometric from 'geometric';


/**
 * A Geographic point on the surface of the earth.
 */
export type Geographic = [lat: number, long: number, altitude?: number];


// NB It may end up being worth replacing the following classes with
// something like Shapetypes
// <https://deardanieldavis.github.io/shapetypes/> that has a similar
// API, if at some time a lot of additional geometric ops become
// necessary.


/**
 * A point in two-dimensional Cartesian space.
 */
export class Cartesian2DPoint {

  /**
   * Constructs a point from a [number, number] tuple.
   */
  public static fromArray(points: [number, number]): Cartesian2DPoint {
    return new Cartesian2DPoint(points[0], points[1]);
  }

  /**
   * The smallest bounding rectangle that contains all given points.
   */
  public static boundsOf(points: Cartesian2DPoint[]): Cartesian2DRectangle {
    return Cartesian2DRectangle.fromPoints(
      new Cartesian2DPoint(
        points.reduce((acc, cur) => Math.min(acc, cur.x), Number.MAX_VALUE),
        points.reduce((acc, cur) => Math.min(acc, cur.y), Number.MAX_VALUE)
      ),
      new Cartesian2DPoint(
        points.reduce((acc, cur) => Math.max(acc, cur.x), Number.MIN_VALUE),
        points.reduce((acc, cur) => Math.max(acc, cur.y), Number.MIN_VALUE)
      )
    );
  }

  /** X-axis coorindate of the point */
  public readonly x: number;

  /** Y-axis coorindate of the point */
  public readonly y: number;

  public constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }

  /** Determines if this point is equal to another. */
  public equals(other: Cartesian2DPoint): boolean {
    return (this.x == other.x) && (this.y == other.y);
  }

  /*
   * Returns the point as `[x, y]` array.
   */
  toArray(): [number, number] {
    return [this.x, this.y];
  }

  /** Generates a string representation of the point, for development only. */
  public toString(): string {
    return `Cartesian2DPoint(${this.x}, ${this.y})`;
  }

}


/**
 * An undirected line in two-dimensional Cartesian space.
 *
 * Since this class represents an undirected line, despite the names
 * of the two points that define the line being `a` and `b`, there is
 * no actual ordering of these.
 *
 * A line differs from a rectangle in that `a.x` and `a.y` may be
 * greater than, less than, or equal to that of `b`.
 */
export class Cartesian2DLine {

  /**
   * Constructs a line from a [[number, number], [number, number]] tuple.
   */
  public static fromArray(points: [[number, number], [number, number]]): Cartesian2DLine {
    return new Cartesian2DLine(
      Cartesian2DPoint.fromArray(points[0]),
      Cartesian2DPoint.fromArray(points[1])
    );
  }

  /**
   * The smallest bounding rectangle that contains all given lines.
   */
  static boundsOf(points: Cartesian2DLine[]): Cartesian2DRectangle {
    return Cartesian2DRectangle.fromPoints(
      new Cartesian2DPoint(
        points.reduce(
          (acc, cur) => Math.min(acc, cur.a.x, cur.b.x), Number.MAX_VALUE
        ),
        points.reduce(
          (acc, cur) => Math.min(acc, cur.a.y, cur.a.y), Number.MAX_VALUE
        )
      ),
      new Cartesian2DPoint(
        points.reduce(
          (acc, cur) => Math.max(acc, cur.a.x, cur.b.x), Number.MIN_VALUE
        ),
        points.reduce(
          (acc, cur) => Math.max(acc, cur.a.y, cur.b.y), Number.MIN_VALUE
        )
      )
    );
  }

  /**
   * Angle of this line in degrees with respect to the positive horizontal axis.
   */
  get angleFromHorizontal(): number {
    return geometric.lineAngle(this.toArray());
  }

  /**
   * Point that lies on the line half way between the two endpoints.
   */
  get midpoint(): Cartesian2DPoint {
    return new Cartesian2DPoint(
      (this.a.x + this.b.x) / 2,
      (this.a.y + this.b.y) / 2,
    );
  }

  /**
   * The smallest bounding rectangle containing this line's two points.
   */
  get bounds(): Cartesian2DRectangle {
    return Cartesian2DRectangle.fromPoints(this.a, this.b);
  }

  /** A point that defines one end of the line. */
  readonly a: Cartesian2DPoint;

  /** A point that defines the other end of the line. */
  readonly b: Cartesian2DPoint;

  constructor(a: Cartesian2DPoint, b: Cartesian2DPoint) {
    this.a = a;
    this.b = b;
  }

  /** Determines if this line is equal to another. */
  equals(other: Cartesian2DLine): boolean {
    return (
      this.a.equals(other.a) && this.b.equals(other.b) ||
        this.a.equals(other.b) && this.b.equals(other.a)
    );
  }

  /**
   * Determines if a point lies on this line.
   */
  contains(point: Cartesian2DPoint): boolean {
    return (
      this.a.equals(point) ||
        this.b.equals(point) ||
        geometric.pointOnLine(point.toArray(), this.toArray())
    );
  }

  /**
   * Determines the point at the other end of the line.
   */
  oppositeOf(point: Cartesian2DPoint): Cartesian2DPoint {
    if (this.a.equals(point)) {
      return this.b;
    }
    if (this.b.equals(point)) {
      return this.a;
    }
    throw new Error(`{this} does not have endpoint ${point}`);
  }

  /**
   * Determines if a point is to the left of this line.
   */
  isLeftOf(point: Cartesian2DPoint): boolean {
    return geometric.pointLeftofLine(point.toArray(), this.toArray());
  }

  /**
   * Determines if a point is to the right of this line.
   */
  isRightOf(point: Cartesian2DPoint): boolean {
    return geometric.pointRightofLine(point.toArray(), this.toArray());
  }

  /**
   * Rotates the segment around the origin.
   */
  rotate(degrees: number): Cartesian2DLine {
    const rotated = geometric.lineRotate(this.toArray(), degrees, [0, 0]);
    return Cartesian2DLine.fromArray(
      rotated.map((p) => p.map(Math.round)) as [[number, number], [number, number]]
    );
  }

  /*
   * Returns the line as an array of point arrays.
   */
  toArray(): [[number, number], [number, number]] {
    return [this.a.toArray(), this.b.toArray()]
  }

  /** Generates a string representation of the line, for development only. */
  toString(): string {
    return `Cartesian2DLine([${this.a}, ${this.b}])`;
  }

}


/**
 * A normalised rectangle in Cartesian 2D space.
 *
 * The rectangle's width and height is normalised to always be greater
 * than or equal to 0.
 */
export class Cartesian2DRectangle {

  /**
   * The rectangle that contains two points.
   */
  static fromPoints(a: Cartesian2DPoint, b: Cartesian2DPoint): Cartesian2DRectangle {
    const origin = new Cartesian2DPoint(
      a.x <= b.x ? a.x : b.x,
      a.y <= b.y ? a.y : b.y
    );
    const maxX = a.x >= b.x ? a.x : b.x;
    const maxY = a.y >= b.y ? a.y : b.y;

    return new Cartesian2DRectangle(
      origin,
      maxX - origin.x,
      maxY - origin.y
    );
  }

  /**
   * The smallest bounding rectangle that contains all given rectangles.
   */
  static boundsOf(points: Cartesian2DRectangle[]): Cartesian2DRectangle {
    const origin = new Cartesian2DPoint(
      points.reduce(
        (acc, cur) => Math.min(acc, cur.origin.x), Number.MAX_VALUE
      ),
      points.reduce(
        (acc, cur) => Math.min(acc, cur.origin.y), Number.MAX_VALUE
      )
    );
    const maxWidth = points.reduce(
      (acc, cur) => Math.max(acc, cur.width), Number.MIN_VALUE
    );
    const maxHeight = points.reduce(
      (acc, cur) => Math.max(acc, cur.height), Number.MIN_VALUE
    );

    return new Cartesian2DRectangle(
      origin,
      maxWidth - origin.x,
      maxHeight - origin.y
    );
  }

  /** Origin point of the rectangle. */
  public readonly origin: Cartesian2DPoint;

  /** Point that is the origin with width and height added. */
  public get opposite() {
    return new Cartesian2DPoint(
      this.origin.x + this.width,
      this.origin.y + this.height
    );
  }

  /** Width of the rectangle, in the positive X axis direction.*/
  public readonly width: number;

  /** Width of the rectangle, in the positive Y axis direction.*/
  public readonly height: number;

  public constructor(origin: Cartesian2DPoint, width: number, height: number) {
    if (width < 0 || height < 0) {
      throw new Error(
        `Width ${width }and height ${height} must be non-negative`
      );
    }
    this.origin = origin;
    this.width = width;
    this.height = height
  }

  /** Determines if this rectangle is equal to another. */
  public equals(other: Cartesian2DRectangle): boolean {
    return (
      this.origin.equals(other.origin) &&
        this.width == other.width &&
        this.height == other.height
    );
  }

  /** Generates a string representation of the rectangle for development only. */
  public toString(): string {
    return `Cartesian2DRectangle((${this.origin.x}, ${this.origin.y}), (${this.width} × ${this.height}))`;
  }

}
