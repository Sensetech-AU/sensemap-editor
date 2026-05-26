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

import * as Model from '../lib/model/devicemap';
import * as Storage from '../lib/storage';


interface Props {
  store: Storage.Store<Model.DeviceMap>;
}

export const DeviceMap: React.FunctionComponent<Props> = ({ store }) => {
  const [mapList, setMapListImp] = React.useState<Model.DeviceMap[]>([]);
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

  function setMapList(maps: Model.DeviceMap[]): void {
    setMapListImp(
      maps.toSorted((a, b) => (a.name || "").localeCompare(b.name || ""))
    );
  }

  function showMap(map: Model.DeviceMap) {
    history.push(`/device-map/map/${map.id}`);
  }

  async function addMap(name: string, device: string) {
    let dimensions: [number, number] = [0, 0];
    switch (device) {
      case 'device-full-size':
        dimensions = [24, 38];
        break;
      case 'device-mini':
        dimensions = [5, 7];
        break;
    }

    const map = new Model.DeviceMap(name, ...dimensions);
    map.updateLabel();

    await store.create(map);
    setMapList(await store.list());
    history.push(`/device-map/map/${map.id}`);
  }

  async function updateMap(map: Model.DeviceMap) {
    await store.update(map);
    setMapList(await store.list());
  }

  async function deleteMaps(maps: Model.DeviceMap[]) {
    for (const map of maps) {
      await store.remove(map.id);
    }
    setMapList(await store.list());
  }

  return (
    <IonPage>
      <IonRouterOutlet>
        <Route exact path={'/device-map'}>
           <MapList maps={mapList}
                    onOpen={showMap}
                    onNew={() => history.push("/device-map/add")}
                    onDelete={deleteMaps}/>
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
