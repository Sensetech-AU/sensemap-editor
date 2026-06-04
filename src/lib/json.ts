/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

// The following definitions are based on:
// https://github.com/microsoft/TypeScript/issues/1897#issuecomment-822032151

export type Value =
 | string
 | number
 | boolean
 | null
 | Value[]
 | {[key: string]: Value};

export interface Object {
  [k: string]: Value
};

export type Array = Value[];
