/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';
import { IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from '@ionic/react';
import { Temporal } from 'temporal-polyfill-lite';

import * as Storage from '../lib/storage';
import * as DeviceMapModel from '../lib/model/devicemap';

import { Welcome } from '../components/Welcome';
import './Home.css';

interface Props {
  mapStore: Storage.Store<DeviceMapModel.DeviceMap> | null;
}

const Home: React.FunctionComponent<Props> = ({ mapStore }) => {
  const [mapList, setMapList] = React.useState<DeviceMapModel.DeviceMap[]>([]);

  React.useEffect(() => {
    let ignore = false;
    async function init(store: Storage.Store<DeviceMapModel.DeviceMap>) {
      if (!ignore) {
        const maps = await store.list();
        setMapList(maps);
        //setMapList(
        //  maps.toSorted((a, b) => Temporal.Instant.compare(
        //    a.updatedAt, b.updatedAt
        //  ))
        //);
      }
    }
    if (mapStore != null) {
      init(mapStore);
    }
    return () => {
      ignore = true;
    };
  }, [mapStore]);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle color="primary">Sensemap</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent color="light" className="ion-padding">
        <Welcome maps={mapList}/>
      </IonContent>
    </IonPage>
  );
};

export default Home;
