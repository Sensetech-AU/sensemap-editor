/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';

import * as Context from '../../context';
import * as Coordinate from '../../lib/model/coordinate';
import * as Connection from '../../lib/connection';
import * as DeviceMap from '../../lib/model/device-map';
import * as DeviceMapService from '../../lib/layout/device-map-service';
import { logger } from '../../lib/logging';

import {
  Pin,
  State,
  pinRadius,
  pinSpacing,
  borderStroke,
  borderPadding
} from './Pin';

import './Simulator.css';


type Props = {
  map: DeviceMap.Map;
  onUpdate?: (map: DeviceMap.Map) => void;
}


export const Simulator: React.FunctionComponent<Props> = (
  { map, onUpdate }: Props
) => {
  const isReadonly = (onUpdate === undefined);
  const isColoured = map instanceof DeviceMapService.ColouredMap;
  const [paintState, setPaintState] = React.useState<State | null>(
    null
  );
  const device = React.useContext<Connection.Device | null>(
    Context.DeviceContext
  );
  const [seenPointerEvents, setSeenPointerEvents] = React.useState<number[]>(
    []
  );

  React.useEffect(() => {
    updateDevice(map);
    return () => {
       clearDevice();
    }
  }, [device, map]);

  const classNames = [ "simulator-device" ];
  if (paintState != null) {
    classNames.push('painting');
  }
  if (isReadonly) {
    classNames.push('read-only');
  }

  function startPainting(x: number, y: number, state: State) {
    setPaintState(state);
    //paint(x, y, state);
  }

  function paint(x: number, y: number, state?: State | null) {
    if (state == undefined) {
      state = paintState;
    }
    if (state != null) {
      const point = new Coordinate.Cartesian2DPoint(x, y);
      const currentState = map.getPinState(point);
      const updatedState = (state === State.Up);
      if (currentState != updatedState) {
        map.drawPoint(point, updatedState);
        updateDevice(map);
        if (onUpdate) {
          onUpdate(map);
        }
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
  const pinComponents = map.pins.map((pinUp, index) => {
    const isEditable = !isReadonly && (y >= 4 || !hasLabel);
    const colour =
      pinUp && isColoured
      ? (map as DeviceMapService.ColouredMap).pinColours[index]
      : undefined;
    const pinComponent = (
      <Pin key={`${x},${y}`}
           x={x} y={y}
           state={pinUp ? State.Up : State.Down}
           isEditable={ isEditable }
           colour={colour}
           onStartPainting={isEditable ? startPainting : undefined}
           onPaint={isEditable ? paint : undefined}/>
    );
    x += 1;
    if (x == map.pinColumns) {
      x = 0;
      y += 1;
    }
    return pinComponent;
  });

  function onPointerDown(event: React.PointerEvent) {
    if (!isReadonly) {
      const seen = [...seenPointerEvents, event.pointerId];
      if (seen.length > 1) {
        // found a multi-touch event, so cancel painting
        finishPaining();
      }
      setSeenPointerEvents(seen);
    }
  }

  function onPointerUp(event: React.PointerEvent) {
    if (!isReadonly) {
      const seen = seenPointerEvents.filter(id => id != event.pointerId);
      setSeenPointerEvents(seen);
      finishPaining();
    }
  }

  function onPointerFinish(event: React.PointerEvent) {
    if (!isReadonly) {
      finishPaining();
    }
  }

  return (
    <svg className={classNames.join(' ')}
         viewBox={viewBox}
         onPointerDown={onPointerDown}
         onPointerUp={onPointerUp}
         onPointerLeave={onPointerFinish}
         onPointerCancel={onPointerFinish}
         // prevent FF context menu from appearing on touch screens
         onContextMenu={(e) => { if (!isReadonly) { e.preventDefault(); }}}>
      <rect x={borderStroke / 2} y={borderStroke / 2}
            width={width - borderStroke} height={height - borderStroke}
            rx={borderStroke * 2} ry={borderStroke * 2}/>
      { pinComponents }
    </svg>
  );
};
