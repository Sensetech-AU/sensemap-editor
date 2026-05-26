/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';
import {
  useHistory,
} from 'react-router-dom';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonItem
} from '@ionic/react';

import { DeviceMap } from '../lib/model/devicemap';

import './Welcome.css';

interface Props {
  maps: DeviceMap[] | null;
}


export const Welcome: React.FunctionComponent<Props> = ({ maps }) => {
  const history = useHistory();
  let content = (
    <>
      <p>Add a map to get started</p>
      <p><IonButton routerLink="/device-map/add">Add a Device Map</IonButton></p>
    </>
  );
  if (maps != null && maps.length > 0) {
    const cards = maps.slice(0, 2).map(
      map => {
        return (
          <IonItem key={map.id}
                   button
                   detail={true}
                   onClick={() => history.push(`/device-map/map/${map.id}`)}>
            { map.name }
          </IonItem>
        );
      });

    content = (
      <>
        { cards }
        <IonItem key={'all'}
                 button
                 detail={true}
                 onClick={() => history.push('/device-map')}>
         View all
        </IonItem>
      </>
    );
  }

  return (
    <IonCard>
      <IonCardHeader>
        <IonCardTitle>Device Maps</IonCardTitle>
      </IonCardHeader>
      <IonCardContent>
        { content }
      </IonCardContent>
    </IonCard>
  );
};
