/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';

import './Pin.css';


export const pinRadius = 1;
export const pinSpacing = 1;
export const borderStroke = pinSpacing;
export const borderPadding = pinSpacing * 2;


export enum State {
  Down = 'down',
  Intermediate = 'intr',
  Up = 'up'
};


type Props = {
  x: number;
  y: number;
  state: State;
  isEditable: boolean;
  onMouseDown?: (x: number, y: number, state: State) => void;
  onMouseEnter?: (x: number, y: number) => void;
}


export const Pin: React.FunctionComponent<Props> = (
  { x, y, state, isEditable, onMouseDown, onMouseEnter }: Props
) => {
  const isReadonly = (onMouseDown === undefined || onMouseEnter === undefined);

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

  const classes = ['simulator-pin', state];
  if (!isEditable) {
    classes.push('read-only');
  }
  return (
    <circle
            cx={borderStroke + borderPadding  + pinRadius + (x * (pinRadius + pinRadius + pinSpacing))}
            cy={borderStroke + borderPadding  + pinRadius + (y * (pinRadius + pinRadius + pinSpacing))}
            r={pinRadius}
            className={classes.join(' ')}
            onMouseDown={onMouseDown ? () => onMouseDown(x, y, flip()) : undefined}
            onMouseEnter={onMouseEnter ? () => onMouseEnter(x, y) : undefined}/>
  );
};
