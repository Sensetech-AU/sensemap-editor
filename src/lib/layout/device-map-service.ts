/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as DeviceMap from '../model/device-map';
import * as SenseMap from '../model/sense-map';
import * as Service from './layout-service';


export class DeviceMapService implements Service.LayoutService<DeviceMap.Map>  {


  public readonly dimensions: DeviceMap.DeviceDimensions;


  public constructor(dimensions: DeviceMap.DeviceDimensions) {
    this.dimensions = dimensions;
  }

  /**
   * Transforms a SenseMap into a DeviceMap.
   *
   * @returns a promise that will resolve to a DeviceMap
   * representation of the input SenseMap.
   * @param input - map to be converted
   */
  public async layoutMap(input: SenseMap.Map): Promise<DeviceMap.Map> {
    const output = new DeviceMap.Map(
      input.name || '', this.dimensions
    );
    if (output.canLabel) {
      output.drawLabel();
    }
    return output;
  }

}
