/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';
import * as Router from 'react-router-dom';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonItem
} from '@ionic/react';

import * as DeviceMap from '../lib/model/device-map';
import * as SenseMap from '../lib/model/sense-map';

import './Welcome.css';


interface Props {
  senseMaps: SenseMap.Map[] | null;
  deviceMaps: DeviceMap.Map[] | null;
}

export const Welcome: React.FunctionComponent<Props> = (
  { senseMaps, deviceMaps }
) => {
  const history = Router.useHistory();

  let senseMapContent = (
    <>
      <p>Add a map to get started</p>
      <p><IonButton routerLink="/sense-map/add">Add a Sense Map</IonButton></p>
    </>
  );
  if (senseMaps != null && senseMaps.length > 0) {
    const cards = senseMaps.slice(0, 2).map(
      map => {
        return (
          <IonItem key={map.id}
                   button
                   lines="none"
                   detail={true}
                   onClick={() => history.push(`/sense-map/map/${map.id}`)}>
            { map.name }
          </IonItem>
        );
      });

    senseMapContent = (
      <>
        { cards }
        <IonItem key={'all'}
                 button
                 lines="none"
                 detail={true}
                 onClick={() => history.push('/sense-map')}>
          <b>View all</b>
        </IonItem>
      </>
    );
  }

  let deviceMapContent = (
    <>
      <p>Add a map to get started</p>
      <p><IonButton routerLink="/device-map/add">Add a Device Map</IonButton></p>
    </>
  );
  if (deviceMaps != null && deviceMaps.length > 0) {
    const cards = deviceMaps.slice(0, 2).map(
      map => {
        return (
          <IonItem key={map.id}
                   button
                   detail={true}
                   lines="none"
                   onClick={() => history.push(`/device-map/map/${map.id}`)}>
            { map.name }
          </IonItem>
        );
      });

    deviceMapContent = (
      <>
        { cards }
        <IonItem key={'all'}
                 button
                 detail={true}
                 lines="none"
                 onClick={() => history.push('/device-map')}>
          <b>View all</b>
        </IonItem>
      </>
    );
  }

  return (
    <>
    <IonCard>
      <IonCardHeader>
        <IonCardTitle>Sense Maps</IonCardTitle>
        <IonCardSubtitle>Floor plan testing</IonCardSubtitle>
      </IonCardHeader>
      <IonCardContent>
        { senseMapContent }
      </IonCardContent>
    </IonCard>

    <IonCard>
      <IonCardHeader>
        <IonCardTitle>Device Maps</IonCardTitle>
        <IonCardSubtitle>Device testing</IonCardSubtitle>
      </IonCardHeader>
      <IonCardContent>
        { deviceMapContent }
      </IonCardContent>
    </IonCard>
    </>
  );
};
