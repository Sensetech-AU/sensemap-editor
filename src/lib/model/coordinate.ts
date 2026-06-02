/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */


/**
 * A Geographic point on the surface of the earth.
 */
export type Geographic = [lat: number, long: number, altitude?: number];


/**
 * A point in two-dimensional Cartesian space.
 */
export class Cartesian2DPoint {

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
