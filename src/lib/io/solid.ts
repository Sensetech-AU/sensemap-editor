/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as Modelling from '@jscad/modeling';
import * as StlSerializer from '@jscad/stl-serializer';

import * as Coordinate from '../model/coordinate';
import * as DeviceMap from '../model/device-map';
import * as Json from '../json';
import * as Model from '../model/base';

import { logger } from '../logging';

// NB This file is designed to be used as a dedicated Web Worker,
// since rendering STL files can be slow and block the UI.


export class WorkerResult {

  model: Blob | null
  message: string | null

  constructor(model: Blob | null,
              message?: string | null) {
    this.model = model || null;
    this.message = message || null;
  }
}


self.onmessage = (e: MessageEvent<Json.Object>) => {
  logger.debug(`Solid exporter worker received message: ${e}`);
  const serialisedMap = e.data;

  let map: DeviceMap.Map | null = null;
  try {
    map = Model.ClassStorageAdaptor.adaptorForClass(
      DeviceMap.Map
    ).unmarshalData(serialisedMap);
  } catch (e) {
    postMessage(new WorkerResult(null, `Not a DeviceMap: ${e}`));
    throw e;
  }

  const exporter = new DeviceMapExporter(map);
  try {
    const model = exporter.convert();
    postMessage(new WorkerResult(model));
  } catch (e) {
    postMessage(new WorkerResult(null, `STL model render failed: ${e}`));
    throw e;
  }
};


/**
 * Converts a DeviceMap to a 3D STL model.
 */
class DeviceMapExporter {

  // All dimensions are in millimeters.

  private static DEFAULT_DEVICE_WIDTH = 65;
  private static DEFAULT_DEVICE_HEIGHT = 100;
  private static DEVICE_DEPTH = 16;
  private static DEVICE_EDGE_RADIUS = 1.5; // guessed
  private static DEVICE_HORIZONTAL_PADDING = (this.DEFAULT_DEVICE_WIDTH - 57.5) / 2;
  private static DEVICE_VERTICAL_PADDING = (this.DEFAULT_DEVICE_HEIGHT - 92.5) / 2;

  private static PIN_DIAMETER = 1.5;
  private static PIN_HEIGHT = 5; // XXX this has no basis in reality
  private static PIN_STROKE = 0.7; // height when raised
  private static PIN_TIP_FILLET_RADIUS = 0.3;
  private static PIN_CENTER_SPACING = 2.5;

  public readonly map: DeviceMap.Map;

  public constructor(map: DeviceMap.Map) {
    this.map = map;
  }

  public convert(): Blob {
    logger.info(`Constructing solids for device ${this.map.name}`);
    const deviceWidth = (
      ((this.map.pinColumns - 1) * DeviceMapExporter.PIN_CENTER_SPACING) +
        (DeviceMapExporter.DEVICE_HORIZONTAL_PADDING * 2)
    );
    const deviceHeight = (
      ((this.map.pinRows - 1) * DeviceMapExporter.PIN_CENTER_SPACING) +
        (DeviceMapExporter.DEVICE_VERTICAL_PADDING * 2)
    );
    let deviceBase = Modelling.primitives.roundedCuboid({
      size: [
        deviceWidth,
        deviceHeight,
        DeviceMapExporter.DEVICE_DEPTH,
      ],
      center: [
        -deviceWidth / 2,
        deviceHeight / 2,
        -DeviceMapExporter.DEVICE_DEPTH / 2
      ],
      roundRadius: DeviceMapExporter.DEVICE_EDGE_RADIUS
    });

    const silos: Modelling.geometries.geom3.Geom3[] = [];
    const pins: Modelling.geometries.geom3.Geom3[] = [];
    let pinCentreX = -DeviceMapExporter.DEVICE_HORIZONTAL_PADDING;
    let pinCentreY = DeviceMapExporter.DEVICE_VERTICAL_PADDING;
    const pinCenterZ = -DeviceMapExporter.PIN_HEIGHT / 2;
    for (let pinY = 0; pinY < this.map.pinRows; pinY++) {
      for (let pinX = 0; pinX < this.map.pinColumns; pinX++) {
        const pinState = this.map.getPinState(
          new Coordinate.Cartesian2DPoint(pinX, pinY)
        )

        silos.push(
          Modelling.primitives.cylinder({
            radius: DeviceMapExporter.PIN_DIAMETER / 2,
            height: DeviceMapExporter.PIN_HEIGHT,
            center: [pinCentreX, pinCentreY, pinCenterZ],
            segments: 16
          })
        );

        pins.push(
          Modelling.primitives.roundedCylinder({
            radius: DeviceMapExporter.PIN_DIAMETER / 2,
            height: DeviceMapExporter.PIN_HEIGHT,
            center: [
              pinCentreX,
              pinCentreY,
              pinState ? pinCenterZ + DeviceMapExporter.PIN_STROKE : pinCenterZ
            ],
            roundRadius: DeviceMapExporter.PIN_TIP_FILLET_RADIUS,
            segments: 16
          })
        );

        pinCentreX -= DeviceMapExporter.PIN_CENTER_SPACING;
      }

      pinCentreX = -DeviceMapExporter.DEVICE_HORIZONTAL_PADDING;
      pinCentreY += DeviceMapExporter.PIN_CENTER_SPACING;
    }

    logger.debug(`Solids constructed, generating final body solid`);

    const data = StlSerializer.serialize(
      {binary: true},
      //[Modelling.booleans.subtract(deviceBase, ...silos)].concat(pins)
      [Modelling.booleans.union(deviceBase, ...pins)]
    );
    logger.debug(`STL model generated`);

    return new Blob(data);
  }

}
