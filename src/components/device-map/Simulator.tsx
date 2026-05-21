/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';

import * as Model from '../../lib/model';

import './Simulator.css';

import { Pin, State } from './Pin';

type Props = {
  map: Model.DeviceMap;
  onUpdate: (map: Model.DeviceMap) => void;
}

export const Simulator: React.FunctionComponent<Props> = (
  { map, onUpdate }: Props
) => {
  const [paintState, setPaintState] = React.useState<State | null>(null);

  const style = {
    gridTemplateColumns: `repeat(${map.pinColumns}, 0fr)`

  };

  function startPainting(x: number, y: number, state: State) {
    const pos = x + (y * map.pinColumns);
    switch (state) {
      case State.Down:
        map.pins[pos] = false;
        break;
      case State.Intermediate:
        map.pins[pos] = false;
        break;
      case State.Up:
        map.pins[pos] = true;
        break;
    }
    setPaintState(state);
    onUpdate(map);
  }

  function paint(x: number, y: number) {
    if (paintState != null) {
      const pos = x + (y * map.pinColumns);
      switch (paintState) {
        case State.Down:
          map.pins[pos] = false;
          break;
        case State.Intermediate:
          map.pins[pos] = false;
          break;
        case State.Up:
          map.pins[pos] = true;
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
  const pinComponents = map.pins.map(pin => {
    const pinComponent = <Pin key={`${x},${y}`}
                              x={x}
                              y={y}
                              state={pin ? State.Up : State.Down}
                              onMouseDown={startPainting}
                              onMouseEnter={paint}/>;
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
