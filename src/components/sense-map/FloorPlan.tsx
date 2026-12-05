/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';

import * as SenseMap from '../../lib/model/sense-map';
import { UUID } from '../../lib/uuid';

import './FloorPlan.css';
import { logger } from '../../lib/logging';


interface Props {
  region: SenseMap.Region;
  onSelect?: (room: SenseMap.Room) => void;
}

interface Params {
  id: UUID;
}

export const FloorPlan: React.FunctionComponent<Props> = ({
  region,
  onSelect
}: Props) => {
  const levelBounds = region.bounds;
  const levelPadding = 10;
  const levelViewBox = [
    levelBounds.origin.x - levelPadding,
    levelBounds.origin.y - levelPadding,
    levelBounds.width + (levelPadding * 2),
    levelBounds.height + (levelPadding * 2)
  ].join(' ');

  const handles = [...region.segments].reduce<React.JSX.Element[]>(
    (list, segment) => {
      const line = segment.line;
      const classNames = [
        'handle',
      ];
      list.push(
        <circle
        key={segment.id + 'a'}
        className={classNames.join(' ')}
        cx={line.a.x}
        cy={line.a.y}
        r={5}/>
      );
      list.push(
        <circle
        key={segment.id + 'b'}
        className={classNames.join(' ')}
        cx={line.b.x}
        cy={line.b.y}
        r={5}/>
      );
      return list;
    },
    []
  );

  const segments = [...region.segments].map(
    segment => {
      logger.debug(`Adding line for ${segment}`);
      const line = segment.line;
      const classNames = [
        'segment',
        segment.constructor.name.toLowerCase(),
        segment.connection == SenseMap.Segment.ConnectionType.EXTERNAL
          ? 'external' : 'internal'
      ];
      return (
        <line
        key={segment.id}
        className={classNames.join(' ')}
        x1={line.a.x}
        y1={line.a.y}
        x2={line.b.x}
        y2={line.b.y}/>
      )
    }
  );

  const rooms = (region instanceof SenseMap.Level)
    ? [ ...region.rooms]
    : [ region as SenseMap.Room ];
  const roomPolys = rooms.map(
    room => {
      logger.debug(`Adding polygon for ${room}`);
      const points = room.points().map(p => p.x + ',' + p.y).join(' ');
      const classNames = ['region', room.constructor.name.toLowerCase()];
      return (
        <polygon key={room.id}
                 className={classNames.join(' ')}
                 onPointerUp={onSelect ? () => onSelect(room) : undefined}
                 points={points}/>
      );
    }
  );

  const features: SenseMap.Feature[] = (region instanceof SenseMap.Level)
    ? region.rooms.map(r => [...r.features]).flat()
    : [ ...(region as SenseMap.Room).features ];
  const featurePolys = features.map(
    feature => {
      logger.debug(`Adding polygon for ${feature}`);
      const points = feature.points().map(p => p.x + ',' + p.y).join(' ');
      const classNames = ['region', feature.constructor.name.toLowerCase()];
      return (
        <polygon key={feature.id}
                 className={classNames.join(' ')}
                 points={points}/>
      );
    }
  );
  return (
    <svg viewBox={levelViewBox} className="sensemap" role="img">
      { roomPolys }
      { featurePolys }
      { segments }
      { handles }
    </svg>
  );
};
