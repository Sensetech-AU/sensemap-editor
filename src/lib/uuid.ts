/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import { v4 as uuidv4 } from "uuid";

// using a branded type here sucks, but this gets us some type safety and avoids
// the overhead of a custom object.

export type UUID = string & { __uuid_brand: void };

export function newUuid(): UUID {
  return uuidv4() as UUID;
}
