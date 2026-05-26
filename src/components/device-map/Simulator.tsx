/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';

import { DeviceMap } from '../../lib/model/devicemap';

import './Simulator.css';

import { Pin, State } from './Pin';

type Props = {
  map: DeviceMap;
  onUpdate: (map: DeviceMap) => void;
}

export const Simulator: React.FunctionComponent<Props> = (
  { map, onUpdate }: Props
) => {
  const [paintState, setPaintState] = React.useState<State | null>(null);

  const style = {
    gridTemplateColumns: `repeat(${map.pinColumns}, 0fr)`

  };

  function startPainting(x: number, y: number, state: State) {
    console.log(map);
    switch (state) {
      case State.Down:
        map.setPin(x, y, false);
        break;
      case State.Intermediate:
        map.setPin(x, y, false);
        break;
      case State.Up:
        map.setPin(x, y, true);
        break;
    }
    setPaintState(state);
    onUpdate(map);
  }

  function paint(x: number, y: number) {
    if (paintState != null) {
      switch (paintState) {
        case State.Down:
          map.setPin(x, y, false);
          break;
        case State.Intermediate:
          map.setPin(x, y, false);
          break;
        case State.Up:
          map.setPin(x, y, true);
          break;
      }
      onUpdate(map);
    }
  }

  function finishPaining() {
    setPaintState(null);
  }

  let x = 0;
  let y = 0;
  const hasLabel = map.canLabel;
  const pinComponents = map.pins.map(pin => {
    const isEditable = (y >= 4 || !hasLabel);
    const pinComponent = <Pin key={`${x},${y}`}
                              x={x}
                              y={y}
                              isEditable={ isEditable }
                              state={pin ? State.Up : State.Down}
                              onMouseDown={isEditable ? startPainting : () => {}}
                              onMouseEnter={isEditable ? paint : () => {}}/>;
    x += 1;
    if (x == map.pinColumns) {
      x = 0;
      y += 1;
    }
    return pinComponent;
  });

  return (
    <div className="simulator-container">
      <div className="simulator-device"
           style={style}
           onMouseUp={finishPaining}
           onMouseLeave={finishPaining}>
        { pinComponents }
      </div>
    </div>
  );
};
