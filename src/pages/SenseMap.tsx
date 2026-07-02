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

import * as Context from '../context';
import * as Model from '../lib/model/sense-map';

import { AddMap } from '../components/sense-map/AddMap';
import { MapList } from '../components/sense-map/MapList';
import { MapView } from '../components/sense-map/MapView';


export const SenseMap: React.FunctionComponent = () => {
  const app = React.useContext(Context.AppContext);
  const [mapList, setMapListImp] = React.useState<Model.Map[]>([]);
  const history = useHistory();

  React.useEffect(() => {
    let ignore = false;
    async function init() {
      if (!ignore) {
        setMapList(await app.senseMaps.list());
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
    history.push(`/sense-map/map/${map.id}`);
  }

  async function addMap(map: Model.Map) {
    await app.senseMaps.create(map);
    setMapList(await app.senseMaps.list());
    history.push(`/sense-map/map/${map.id}`);
  }

  async function updateMap(map: Model.Map) {
    await app.senseMaps.update(map);
    setMapList(await app.senseMaps.list());
  }

  async function deleteMaps(maps: Model.Map[]) {
    for (const map of maps) {
      await app.senseMaps.remove(map.id);
    }
    setMapList(await app.senseMaps.list());
  }

  return (
    <IonPage className="sense-map-page">
      <IonRouterOutlet>
        <Route exact path={'/sense-map'}>
           <MapList maps={mapList}
                    onOpen={showMap}
                    onNew={() => history.push("/sense-map/add")}
                    onDelete={deleteMaps}
                    onBack={() => history.push("/")}/>
        </Route>
        <Route exact path={'/sense-map/add'}>
          <AddMap onBack={() => history.goBack()}
                  onCreate={addMap}/>
        </Route>
        <Route exact path={'/sense-map/map/:id'}>
          <MapView onUpdate={updateMap}
                   onBack={() => history.push("/sense-map")}/>
        </Route>
     </IonRouterOutlet>
    </IonPage>
  );
};
