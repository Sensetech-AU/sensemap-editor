/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as Base from './base';
import * as Json from '../json';


/**
 * Represent the areas and objects present inside a walled structure.
 */
export class SenseMap extends Base.Entity {

  constructor(name: string) {
    super(name);
  }

}


class SenseMapAdaptor extends Base.EntityStorageAdaptor<SenseMap> {

  constructor() {
    super('Model.SenseMap.SenseMap', SenseMap);
  }

  override marshalProperties(instance: SenseMap): Json.Object {
    return {
      ...super.marshalProperties(instance)
    };
  }

  override unmarshalProperties(data: Json.Object): Base.AttrObject {
    return {
      ...super.unmarshalProperties(data)
    };
  }

}

Base.StorageAdaptor.registerAdaptor(
  SenseMap, new SenseMapAdaptor()
);
