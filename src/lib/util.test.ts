/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as uuid from "uuid";

import * as util from './util';

test('UUID construction', () => {
  expect(uuid.validate(util.newUuid())).toBe(true);
});
