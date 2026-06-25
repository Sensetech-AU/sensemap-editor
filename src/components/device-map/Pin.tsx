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
  onStartPainting?: (x: number, y: number, state: State) => void;
  onPaint?: (x: number, y: number) => void;
}


export const Pin: React.FunctionComponent<Props> = ({
  x,
  y,
  state,
  isEditable,
  onStartPainting,
  onPaint
}: Props) => {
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

  function onPointerDown(event: React.PointerEvent) {
    if (onStartPainting && event.pointerId == 0) {
      onStartPainting(x, y, flip());
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function onPointerMove(event: React.PointerEvent) {
    if (onPaint && event.pointerId == 0) {
      onPaint(x, y);
    }
  }

  const classes = ['simulator-pin', state];
  if (!isEditable) {
    classes.push('read-only');
  }

  const borderSpace = borderStroke + borderPadding;
  const pinOffset = pinRadius + pinRadius + pinSpacing;
  const cx = borderSpace + pinSpacing + (x * pinOffset);
  const cy = borderSpace + pinSpacing + (y * pinOffset);
  return (
    <circle cx={cx}
            cy={cy}
            r={pinRadius}
            className={classes.join(' ')}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            // prevent FF context menu from appearing on touch screens
            onContextMenu={(e) => { if (!isEditable) { e.preventDefault(); }}}/>
  );
};
