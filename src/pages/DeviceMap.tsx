/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';
import {
  Route,
  useHistory
} from 'react-router-dom';
import {
  IonPage,
  IonRouterOutlet,
}
from '@ionic/react';

import { AddMap } from '../components/device-map/AddMap';
import { MapList } from '../components/device-map/MapList';
import { MapView } from '../components/device-map/MapView';

import * as Model from '../lib/model/device-map';
import * as Storage from '../lib/storage';


interface Props {
  store: Storage.Store<Model.Map>;
}


export const DeviceMap: React.FunctionComponent<Props> = ({ store }) => {
  const [mapList, setMapListImp] = React.useState<Model.Map[]>([]);
  const history = useHistory();

  React.useEffect(() => {
    let ignore = false;
    async function init() {
      if (!ignore) {
        setMapList(await store.list());
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, []);

  function setMapList(maps: Model.Map[]): void {
    setMapListImp(
      maps.toSorted((a, b) => (a.name || "").localeCompare(b.name || ""))
    );
  }

  function showMap(map: Model.Map) {
    history.push(`/device-map/map/${map.id}`);
  }

  async function addMap(name: string, deviceType: string) {
    let device: Model.DeviceDimensions | null = null;
    switch (deviceType) {
      case 'device-full-size':
        device = Model.DefaultDimensions;
        break;
      case 'device-mini':
        device = Model.MiniDimensions;
        break;
    }
    const dimensions: [number, number] = device != null
      ? [device.pinColumns, device.pinRows] : [0, 0];

    const map = new Model.Map(name, new Model.DeviceDimensions(...dimensions));
    map.drawLabel();

    await store.create(map);
    setMapList(await store.list());
    history.push(`/device-map/map/${map.id}`);
  }

  async function updateMap(map: Model.Map) {
    await store.update(map);
    setMapList(await store.list());
  }

  async function deleteMaps(maps: Model.Map[]) {
    for (const map of maps) {
      await store.remove(map.id);
    }
    setMapList(await store.list());
  }

  return (
    <IonPage className="device-map-page">
      <IonRouterOutlet>
        <Route exact path={'/device-map'}>
           <MapList store={store}
                    maps={mapList}
                    onOpen={showMap}
                    onNew={() => history.push("/device-map/add")}
                    onDelete={deleteMaps}
                    onBack={() => history.push("/")}/>
        </Route>
        <Route exact path={'/device-map/add'}>
          <AddMap onBack={() => history.goBack()}
                  onCreate={addMap}/>
        </Route>
        <Route exact path={'/device-map/map/:id'}>
          <MapView store={store}
                   onUpdate={updateMap}
                   onBack={() => history.push("/device-map")}/>
        </Route>
     </IonRouterOutlet>
    </IonPage>
  );
};
