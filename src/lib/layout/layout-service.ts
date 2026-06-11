/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as SenseMap from '../model/sense-map';

/**
 * Base interface for classes that transform SenseMaps into other map representations.
 *
 * @typeParam T - type of maps this service generates from a SenseMap.
 */
export interface LayoutService<T> {

  /**
   * Transforms a SenseMap into some other representation T.
   *
   * @returns a promise that will resolve to the converted map object
   * @param input - map to be converted
   */
  layoutMap(input: SenseMap.Map): Promise<T>

}
