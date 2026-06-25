/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';

import * as App from '../../App';
import * as Coordinate from '../../lib/model/coordinate';
import * as Connection from '../../lib/connection';
import * as DeviceMap from '../../lib/model/devicemap';

import {
  Pin,
  State,
  pinRadius,
  pinSpacing,
  borderStroke,
  borderPadding
} from './Pin';
import { logger } from '../../lib/logging';

import './Simulator.css';


type Props = {
  map: DeviceMap.Map;
  onUpdate?: (map: DeviceMap.Map) => void;
}


export const Simulator: React.FunctionComponent<Props> = (
  { map, onUpdate }: Props
) => {
  const isReadonly = (onUpdate === undefined);
  const [paintState, setPaintState] = React.useState<State | null>(null);
  const device = React.useContext<Connection.Device | null>(App.DeviceContext);

  React.useEffect(() => {
    updateDevice(map);
    return () => {
       clearDevice();
    }
  }, [device, map]);

  const containerClassNames = [ "simulator-container" ];
  if (DeviceMap.DefaultDimensions.matches(map)) {
    containerClassNames.push('standard-device');
  } else if (DeviceMap.MiniDimensions.matches(map)) {
    containerClassNames.push('mini-device');
  } else {
    containerClassNames.push('custom-device');
  }
  if (isReadonly) {
    containerClassNames.push('read-only');
  }

  function startPainting(x: number, y: number, state: State) {
    const point = new Coordinate.Cartesian2DPoint(x, y);
    switch (state) {
      case State.Down:
        map.drawPoint(point, false);
        break;
      case State.Intermediate:
        map.drawPoint(point, false);
        break;
      case State.Up:
        map.drawPoint(point, true);
        break;
    }
    updateDevice(map);
    setPaintState(state);
    if (onUpdate) {
      onUpdate(map);
    }
  }

  function paint(x: number, y: number) {
    if (paintState != null) {
      const point = new Coordinate.Cartesian2DPoint(x, y);
      switch (paintState) {
        case State.Down:
          map.drawPoint(point, false);
          break;
        case State.Intermediate:
          map.drawPoint(point, false);
          break;
        case State.Up:
          map.drawPoint(point, true);
          break;
      }
      updateDevice(map);
      if (onUpdate) {
        onUpdate(map);
      }
    }
  }

  function finishPaining() {
    setPaintState(null);
  }

  async function updateDevice(map: DeviceMap.Map): Promise<void> {
    const d = device;
    if (d != null && d.configuration.matches(map)) {
      try {
        await d.updateMap(map);
      } catch (e) {
        logger.error(`Failed to send map to device ${d}: ${e}`);
        throw e;
      }
    }
  }

  async function clearDevice(): Promise<void> {
    const d = device;
    if (d != null) {
      try {
        await d.clear();
      } catch (e) {
        logger.error(`Failed to clear device ${d}: ${e}`);
        throw e;
      }
    }
  }

  const width = (
    (map.pinColumns * pinRadius * 2) +
      ((map.pinColumns - 1) * pinSpacing) +
      (borderStroke * 2) +
      (borderPadding * 2)
  );
  const height = (
    (map.pinRows * pinRadius * 2) +
      ((map.pinRows - 1) * pinSpacing) +
      (borderStroke * 2) +
      (borderPadding * 2)
  );
  const viewBox = [0, 0, width, height].join(' ');

  let x = 0;
  let y = 0;
  const hasLabel = map.canLabel;
  const pinComponents = map.pins.map(pin => {
    const isEditable = !isReadonly && (y >= 4 || !hasLabel);
    const pinComponent = <Pin key={`${x},${y}`}
                              x={x} y={y}
                              isEditable={ isEditable }
                              state={pin ? State.Up : State.Down}
                              onMouseDown={isEditable ? startPainting : undefined}
                              onMouseEnter={isEditable ? paint : undefined}/>;
    x += 1;
    if (x == map.pinColumns) {
      x = 0;
      y += 1;
    }
    return pinComponent;
  });

  return (
    <div className={containerClassNames.join(' ')}>
      <svg className="simulator-device"
           viewBox={viewBox}
           onMouseUp={!isReadonly ? finishPaining : undefined}
           onMouseLeave={!isReadonly ? finishPaining : undefined}>
        <rect x={borderStroke / 2} y={borderStroke / 2}
              width={width - borderStroke} height={height - borderStroke}
              rx={borderStroke * 2} ry={borderStroke * 2}/>
        { pinComponents }
      </svg>
    </div>
  );
};
