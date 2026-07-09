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

import * as Context from '../context';
import * as Base from '../lib/model/base';
import * as DeviceMap from '../lib/model/device-map';
import * as SenseMap from '../lib/model/sense-map';
import * as Storage from '../lib/storage';

import { Config } from '../components/device-config/device-config';

import './Welcome.css';


export const Welcome: React.FunctionComponent = () => {
  const app = React.useContext(Context.AppContext);
  const history = Router.useHistory();
  const [senseMaps, setSenseMaps] = React.useState<SenseMap.Map[]>([]);
  const [deviceMaps, setDeviceMaps] = React.useState<DeviceMap.Map[]>([]);
  const [deviceConfigs, setDeviceConfigs] = React.useState<Config[]>([]);

  React.useEffect(
    newListStoreUseEffectCallback(app.senseMaps, setSenseMaps), []
  );
  React.useEffect(
    newListStoreUseEffectCallback(app.deviceMaps, setDeviceMaps), []
  );
  React.useEffect(
    newListStoreUseEffectCallback(app.deviceConfigs, setDeviceConfigs), []
  );

  let senseMapContent = (
    <>
      <p>Add a map to get started</p>
      <p><IonButton routerLink="/sense-map/add">Add a floor plan</IonButton></p>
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

  const deviceConfigContent = (
    <IonItem key={'all'}
             button
             detail={true}
             lines="none"
             onClick={() => history.push('/device-config')}>
      View all
    </IonItem>
  );

  return (
    <>
      <IonCard>
        <IonCardHeader>
          <IonCardTitle>Floor Plans</IonCardTitle>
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

      <IonCard>
        <IonCardHeader>
          <IonCardTitle>Device Configs</IonCardTitle>
          <IonCardSubtitle>Device configuration</IonCardSubtitle>
        </IonCardHeader>
        <IonCardContent>
          { deviceConfigContent }
        </IonCardContent>
      </IonCard>
    </>
  );
};


function newListStoreUseEffectCallback<
  E extends Base.Entity,
  S extends Storage.Store<E>
>(
  store: S,
  stateSetter: React.Dispatch<React.SetStateAction<E[]>>
) {
  return () => {
    let ignore = false;
    async function init() {
      const entities = await store.list();
      if (!ignore) {
        stateSetter(entities);
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }
}
