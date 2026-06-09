/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';
import { IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from '@ionic/react';
import { Temporal } from 'temporal-polyfill-lite';

import * as DeviceMap from '../lib/model/devicemap';
import * as SenseMap from '../lib/model/sensemap';
import * as Storage from '../lib/storage';

import { Welcome } from '../components/Welcome';
import './Home.css';

interface Props {
  senseMapStore: Storage.Store<SenseMap.Map> | null;
  deviceMapStore: Storage.Store<DeviceMap.Map> | null;
}

const Home: React.FunctionComponent<Props> = ({ senseMapStore, deviceMapStore }) => {
  const [senseMapList, setSenseMapList] = React.useState<SenseMap.Map[]>([]);
  const [deviceMapList, setDeviceMapList] = React.useState<DeviceMap.Map[]>([]);

  React.useEffect(() => {
    let ignore = false;
    async function init(store: Storage.Store<SenseMap.Map>) {
      if (!ignore) {
        const maps = await store.list();
        setSenseMapList(maps);
        //setSenseMapList(
        //  maps.toSorted((a, b) => Temporal.Instant.compare(
        //    a.updatedAt, b.updatedAt
        //  ))
        //);
      }
    }
    if (senseMapStore != null) {
      init(senseMapStore);
    }
    return () => {
      ignore = true;
    };
  }, [senseMapStore]);

  React.useEffect(() => {
    let ignore = false;
    async function init(store: Storage.Store<DeviceMap.Map>) {
      if (!ignore) {
        const maps = await store.list();
        setDeviceMapList(maps);
        //setDeviceMapList(
        //  maps.toSorted((a, b) => Temporal.Instant.compare(
        //    a.updatedAt, b.updatedAt
        //  ))
        //);
      }
    }
    if (deviceMapStore != null) {
      init(deviceMapStore);
    }
    return () => {
      ignore = true;
    };
  }, [deviceMapStore]);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle color="primary">Sensemap</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent color="light" className="ion-padding">
        <Welcome senseMaps={senseMapList} deviceMaps={deviceMapList}/>
      </IonContent>
    </IonPage>
  );
};

export default Home;
