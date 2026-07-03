/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as Base from '../../lib/model/base';
import * as DeviceMap from '../../lib/model/device-map';
import * as Json from '../../lib/json';


export class Config extends Base.Entity {

  public static readonly Comparator = (a: Config, b: Config) => {
    return (a.name || "").localeCompare(b.name || "")
  }

  public readonly dimensions: DeviceMap.DeviceDimensions;
  public isDefault = false;

  constructor(name: string | null,
              dimensions: DeviceMap.DeviceDimensions) {
    super(name);
    this.dimensions = dimensions;
  }

}



interface ConfigDto extends Json.Object {

  dimensions: DeviceDimensionsDto;
  isDefault: boolean;

}


interface DeviceDimensionsDto extends Json.Object {

  pinColumns: number;
  pinRows: number;

}


class ConfigManager
  extends Base.EntityStorageAdaptor<Config> {

  constructor() {
    super('', Config);
  }

  override marshalProperties(instance: Config): ConfigDto {
    return {
      ...super.marshalProperties(instance),
      dimensions: {
        pinColumns: instance.dimensions.pinColumns,
        pinRows: instance.dimensions.pinRows
      },
      isDefault: instance.isDefault
    };
  }

  override unmarshalProperties(data: ConfigDto): Base.AttrObject {
    return {
      ...super.unmarshalProperties(data),
      dimensions: new DeviceMap.DeviceDimensions(
        data.dimensions?.pinColumns,
        data.dimensions?.pinRows,
      ),
      isDefault: data.isDefault
    };
  }

}

Base.StorageAdaptor.registerAdaptor(
  Config,
  new ConfigManager()
);
