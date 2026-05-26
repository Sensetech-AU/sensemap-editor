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

import { AddMap } from '../components/sense-map/AddMap';
import { MapList } from '../components/sense-map/MapList';
import { MapView } from '../components/sense-map/MapView';

import * as Model from '../lib/model/sensemap';
import * as Storage from '../lib/storage';


interface Props {
  store: Storage.Store<Model.SenseMap>;
}

export const SenseMap: React.FunctionComponent<Props> = ({ store }) => {
  const [mapList, setMapListImp] = React.useState<Model.SenseMap[]>([]);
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

  function setMapList(maps: Model.SenseMap[]): void {
    setMapListImp(
      maps.toSorted((a, b) => (a.name || "").localeCompare(b.name || ""))
    );
  }

  function showMap(map: Model.SenseMap) {
    history.push(`/sense-map/map/${map.id}`);
  }

  async function addMap(name: string) {
    const map = new Model.SenseMap(name);

    await store.create(map);
    setMapList(await store.list());
    history.push(`/sense-map/map/${map.id}`);
  }

  async function updateMap(map: Model.SenseMap) {
    await store.update(map);
    setMapList(await store.list());
  }

  async function deleteMaps(maps: Model.SenseMap[]) {
    for (const map of maps) {
      await store.remove(map.id);
    }
    setMapList(await store.list());
  }

  return (
    <IonPage>
      <IonRouterOutlet>
        <Route exact path={'/sense-map'}>
           <MapList maps={mapList}
                    onOpen={showMap}
                    onNew={() => history.push("/sense-map/add")}
                    onDelete={deleteMaps}/>
        </Route>
        <Route exact path={'/sense-map/add'}>
          <AddMap onBack={() => history.goBack()}
                  onCreate={addMap}/>
        </Route>
        <Route exact path={'/sense-map/map/:id'}>
          <MapView store={store}
                   onUpdate={updateMap}
                   onBack={() => history.push("/sense-map")}/>
        </Route>
     </IonRouterOutlet>
    </IonPage>
  );
};
