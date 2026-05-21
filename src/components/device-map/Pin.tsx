/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';

import './Pin.css';

export enum State {
  Down = 'down',
  Intermediate = 'intr',
  Up = 'up'
};

type Props = {
  x: number;
  y: number;
  state: State;
  onMouseDown: (x: number, y: number, state: State) => void;
  onMouseEnter: (x: number, y: number) => void;
}

export const Pin: React.FunctionComponent<Props> = (
  { x, y, state, onMouseDown, onMouseEnter }: Props
) => {

  function flip(): State {
    switch (state) {
      case State.Down:
        return State.Up;
      case State.Intermediate:
        return State.Down;
      case State.Up:
        return State.Down;
    }
  }

  const classes = ["simulator-pin", state];
  return (
    <div className={classes.join(' ')}
         onMouseDown={() => onMouseDown(x, y, flip())}
         onMouseEnter={() => onMouseEnter(x, y)}/>
  );
};
