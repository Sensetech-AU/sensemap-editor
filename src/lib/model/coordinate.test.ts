/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as model from './coordinate';

describe('Cartesian2DPoint', () => {
  test('fromArray', () => {
    const point = model.Cartesian2DPoint.fromArray([1, 2]);
    expect(point.x).toEqual(1);
    expect(point.y).toEqual(2);
  });

  test('constructor', () => {
    const point = new model.Cartesian2DPoint(1, 2);
    expect(point.x).toEqual(1);
    expect(point.y).toEqual(2);
  });

  test('boundsOf', () => {
    const bounds = model.Cartesian2DPoint.boundsOf(
      [
        new model.Cartesian2DPoint(1, -2),
        new model.Cartesian2DPoint(-3, 4)
      ]
    );
    expect(bounds.origin.x).toEqual(-3);
    expect(bounds.origin.y).toEqual(-2);
    expect(bounds.width).toEqual(4);
    expect(bounds.height).toEqual(6);
  });

  test('equals', () => {
    const a = new model.Cartesian2DPoint(1, 2);
    const b = new model.Cartesian2DPoint(1, 2);
    expect(a.equals(b)).toBe(true);
    expect(b.equals(a)).toBe(true);

    const c = new model.Cartesian2DPoint(1, -1);
    const d = new model.Cartesian2DPoint(-1, 2);
    expect(a.equals(c)).toBe(false);
    expect(c.equals(d)).toBe(false);
    expect(a.equals(d)).toBe(false);
    expect(d.equals(a)).toBe(false);
  });

  test('toArray', () => {
    expect(
      new model.Cartesian2DPoint(1, 2).toArray()
    ).toEqual([1, 2]);
  });

  test('toString', () => {
    expect(
      new model.Cartesian2DPoint(1, 2).toString()
    ).toBe('Cartesian2DPoint(1, 2)');
  });
});


describe('Cartesian2DLine', () => {
  test('fromArray', () => {
    const line = model.Cartesian2DLine.fromArray([[1, 2], [3, 4]]);
    expect(line.a).toEqual(model.Cartesian2DPoint.fromArray([1, 2]));
    expect(line.b).toEqual(model.Cartesian2DPoint.fromArray([3, 4]));
  });

  test('constructor', () => {
    const line = new model.Cartesian2DLine(
      new model.Cartesian2DPoint( 0, 1 ),
      new model.Cartesian2DPoint( 2, 3 )
    );
    expect(line.a.x).toEqual(0);
    expect(line.a.y).toEqual(1);
    expect(line.b.x).toEqual(2);
    expect(line.b.y).toEqual(3);
  });

  test('boundsOf', () => {
    const bounds = model.Cartesian2DLine.boundsOf(
      [
        new model.Cartesian2DLine(
          new model.Cartesian2DPoint( 10, -20 ),
          new model.Cartesian2DPoint( -30, 40 )
        ),
        new model.Cartesian2DLine(
          new model.Cartesian2DPoint( 100, -200 ),
          new model.Cartesian2DPoint( -300, 400 )
        )
      ]
    );
    expect(bounds.origin.x).toEqual(-300);
    expect(bounds.origin.y).toEqual(-200);
    expect(bounds.width).toEqual(400);
    expect(bounds.height).toEqual(600);
  });

  test('angleFromHorizontal', () => {
    expect(
      new model.Cartesian2DLine(
        new model.Cartesian2DPoint( 0, 0 ),
        new model.Cartesian2DPoint( 1, 1 )
      ).angleFromHorizontal
    ).toEqual(45);
    expect(
      new model.Cartesian2DLine(
        new model.Cartesian2DPoint( 0, 0 ),
        new model.Cartesian2DPoint( -1, 1 )
      ).angleFromHorizontal
    ).toEqual(135);
    expect(
      new model.Cartesian2DLine(
        new model.Cartesian2DPoint( 0, 0 ),
        new model.Cartesian2DPoint( 1, -1 )
      ).angleFromHorizontal
    ).toEqual(-45);
    expect(
      new model.Cartesian2DLine(
        new model.Cartesian2DPoint( 0, 0 ),
        new model.Cartesian2DPoint( -1, -1 )
      ).angleFromHorizontal
    ).toEqual(-135);

    expect(
      new model.Cartesian2DLine(
        new model.Cartesian2DPoint( 1, 1 ),
        new model.Cartesian2DPoint( 2, 2 )
      ).angleFromHorizontal
    ).toEqual(45);
    expect(
      new model.Cartesian2DLine(
        new model.Cartesian2DPoint( -2, -2 ),
        new model.Cartesian2DPoint( -1, -1 )
      ).angleFromHorizontal
    ).toEqual(45);
    expect(
      new model.Cartesian2DLine(
        new model.Cartesian2DPoint( 1, 2 ),
        new model.Cartesian2DPoint( 2, 1 )
      ).angleFromHorizontal
    ).toEqual(-45);
  });

  test('rotate', async () => {
    const line = model.Cartesian2DLine.fromArray([[0, 0], [1, 0]]);
    expect(line.rotate(90)).toEqual(
      model.Cartesian2DLine.fromArray([[0, 0], [0, 1]])
    );

    expect(line.rotate(-90)).toEqual(
      model.Cartesian2DLine.fromArray([[0, 0], [0, -1]])
    );
  });

  test('contains', () => {
    const line = new model.Cartesian2DLine(
      new model.Cartesian2DPoint( -1, -1 ),
      new model.Cartesian2DPoint( 1, 1 )
    );
    expect(line.contains(new model.Cartesian2DPoint(-1, -1))).toBe(true);
    expect(line.contains(new model.Cartesian2DPoint(1, 1))).toBe(true);
    expect(line.contains(new model.Cartesian2DPoint(0, 0))).toBe(true);
    expect(line.contains(new model.Cartesian2DPoint(1, 0))).toBe(false);
    expect(line.contains(new model.Cartesian2DPoint(0, 1))).toBe(false);
  });

  test('equals', () => {
    const a = new model.Cartesian2DLine(
      new model.Cartesian2DPoint( 10, 20 ),
      new model.Cartesian2DPoint( 30, 40 )
    );
    const b = new model.Cartesian2DLine(
      new model.Cartesian2DPoint( 10, 20 ),
      new model.Cartesian2DPoint( 30, 40 )
    );
    const c = new model.Cartesian2DLine(
      new model.Cartesian2DPoint( 30, 40 ),
      new model.Cartesian2DPoint( 10, 20 )
    );
    expect(a.equals(b)).toBe(true);
    expect(a.equals(c)).toBe(true);
    expect(b.equals(a)).toBe(true);
    expect(b.equals(a)).toBe(true);


    const d = new model.Cartesian2DLine(
      new model.Cartesian2DPoint( 0, 20 ),
      new model.Cartesian2DPoint( 30, 40 )
    );
    const e = new model.Cartesian2DLine(
      new model.Cartesian2DPoint( 10, 20 ),
      new model.Cartesian2DPoint( 30, 0 )
    );

    expect(a.equals(d)).toBe(false);
    expect(a.equals(e)).toBe(false);
    expect(c.equals(d)).toBe(false);
    expect(c.equals(e)).toBe(false);
  });

  test('toArray', () => {
    expect(
      new model.Cartesian2DLine(
        new model.Cartesian2DPoint( 1, 2 ),
        new model.Cartesian2DPoint( 3, 4 )
      ).toArray()
    ).toEqual([[1, 2], [3, 4]]);
  });

  test('toString', () => {
    expect(
      new model.Cartesian2DLine(
        new model.Cartesian2DPoint( 1, 2 ),
        new model.Cartesian2DPoint( 3, 4 )
      ).toString()
    ).toBe('Cartesian2DLine([Cartesian2DPoint(1, 2), Cartesian2DPoint(3, 4)])');
  });
});


describe('Cartesian2DRectangle', () => {
  test('constructor', () => {
    const rect = new model.Cartesian2DRectangle(
      new model.Cartesian2DPoint( 0, 1 ), 2, 3
    );
    expect(rect.origin.x).toEqual(0);
    expect(rect.origin.y).toEqual(1);
    expect(rect.width).toEqual(2);
    expect(rect.height).toEqual(3);
  });

  test('boundsOf', () => {
    const bounds = model.Cartesian2DRectangle.boundsOf(
      [
        new model.Cartesian2DRectangle(
          new model.Cartesian2DPoint( 10, -20 ), 300, 400
        ),
        new model.Cartesian2DRectangle(
          new model.Cartesian2DPoint( -100, 200 ), 30, 40
        )
      ]
    );
    expect(bounds.origin.x).toEqual(-100);
    expect(bounds.origin.y).toEqual(-20);
    expect(bounds.width).toEqual(400);
    expect(bounds.height).toEqual(420);
  });

  test('equals', () => {
    const a = new model.Cartesian2DRectangle(
      new model.Cartesian2DPoint( 10, 20 ), 30, 40
    );
    const b = new model.Cartesian2DRectangle(
      new model.Cartesian2DPoint( 10, 20 ), 30, 40
    );
    expect(a.equals(b)).toBe(true);
    expect(b.equals(a)).toBe(true);


    const c = new model.Cartesian2DRectangle(
      new model.Cartesian2DPoint( 10, 20 ), 300, 400
    );
    const d = new model.Cartesian2DRectangle(
      new model.Cartesian2DPoint( 1, 2 ), 30, 40
    );

    expect(a.equals(c)).toBe(false);
    expect(a.equals(d)).toBe(false);
    expect(c.equals(a)).toBe(false);
    expect(d.equals(a)).toBe(false);
  });

  test('toString', () => {
    expect(
      new model.Cartesian2DRectangle(
        new model.Cartesian2DPoint( 1, 2 ), 3, 4
      ).toString()
    ).toBe('Cartesian2DRectangle((1, 2), (3 × 4))');
  });
});
