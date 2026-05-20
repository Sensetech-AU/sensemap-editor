/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';
import {
  Route,
  RouteComponentProps
} from 'react-router-dom';
import {
  IonPage,
  IonRouterOutlet,
}
 from '@ionic/react';

import { AddMap } from '../components/device-map/AddMap';
import { MapList } from '../components/device-map/MapList';
import { MapView } from '../components/device-map/MapView';

import * as Model from '../lib/model';
import * as Storage from '../lib/storage';

export const DeviceMap: React.FunctionComponent<RouteComponentProps> = (
  { match, history }
) => {
  const mapStore = React.useRef<Storage.Store<Model.DeviceMap>>(
    new Storage.IndexDbStore(Model.DeviceMap)
  );
  const [mapList, setMapListImp] = React.useState<Model.DeviceMap[]>([]);
  const [currentMap, setCurrentMap] = React.useState<Model.DeviceMap | null>(null);

  function setMapList(maps: Model.DeviceMap[]): void {
    setMapListImp(
      maps.toSorted((a, b) => (a.name || "").localeCompare(b.name || ""))
    );
  }

  React.useEffect(() => {
    const store = mapStore.current;
    let ignore = false;
    async function init() {
      if (!ignore && !store.isInitialised) {
        await store.initialise(window.indexedDB);
      }
      if (!ignore) {
        setMapList(await store.list());
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, []);

  function showMap(map: Model.DeviceMap) {
    setCurrentMap(map);
    history.push(`${match.url}/map/${map.id}`);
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

    const model = new Model.DeviceMap(name, ...dimensions)
    const store = mapStore.current;
    await store.create(model);
    setMapList(await store.list());
    setCurrentMap(model);
    history.push(`${match.url}/map/${model.id}`);
  }

  async function updateMap(map: Model.DeviceMap) {
    const store = mapStore.current;
    await store.update(map);
    setMapList(await store.list());
  }

  async function deleteMaps(maps: Model.DeviceMap[]) {
    const store = mapStore.current;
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
          { currentMap != null &&
            <MapView map={currentMap}
                     onUpdate={updateMap}
                     onBack={() => history.push("/device-map")}/>
          }
        </Route>
     </IonRouterOutlet>
    </IonPage>
  );
};
