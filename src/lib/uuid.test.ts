/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as uuid from "uuid";

import * as lib from './uuid';

test('UUID construction', () => {
  expect(uuid.validate(lib.newUuid())).toBe(true);
});
