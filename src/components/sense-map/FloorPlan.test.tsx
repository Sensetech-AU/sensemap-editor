/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import { render } from '@testing-library/react';

import * as Demo from '../../lib/model/demo';

import { FloorPlan } from './FloorPlan';

describe('FloorPlan', () => {
  const piperSt = Demo.buildStockSensemaps()[0];

  test('Renders Piper Street Ground Floor', () => {
    const result = render(
      <FloorPlan map={piperSt} level={piperSt.levels[0]} />
    );
    expect(result.baseElement).toBeDefined();
  });

  test('Renders Piper Street Upper Floor', () => {
    const result = render(
      <FloorPlan map={piperSt} level={piperSt.levels[1]} />
    );
    expect(result.baseElement).toBeDefined();
  });
});
