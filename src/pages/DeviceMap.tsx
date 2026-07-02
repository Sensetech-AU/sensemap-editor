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
import * as Model from '../lib/model/device-map';

import { AddMap } from '../components/device-map/AddMap';
import { MapList } from '../components/device-map/MapList';
import { MapView } from '../components/device-map/MapView';


export const DeviceMap: React.FunctionComponent = () => {
  const app = React.useContext(Context.AppContext);
  const [mapList, setMapListImp] = React.useState<Model.Map[]>([]);
  const history = useHistory();

  React.useEffect(() => {
    let ignore = false;
    async function init() {
      if (!ignore) {
        setMapList(await app.deviceMaps.list());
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

    await app.deviceMaps.create(map);
    setMapList(await app.deviceMaps.list());
    history.push(`/device-map/map/${map.id}`);
  }

  async function updateMap(map: Model.Map) {
    await app.deviceMaps.update(map);
    setMapList(await app.deviceMaps.list());
  }

  async function deleteMaps(maps: Model.Map[]) {
    for (const map of maps) {
      await app.deviceMaps.remove(map.id);
    }
    setMapList(await app.deviceMaps.list());
  }

  return (
    <IonPage className="device-map-page">
      <IonRouterOutlet>
        <Route exact path={'/device-map'}>
           <MapList maps={mapList}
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
          <MapView onUpdate={updateMap}
                   onBack={() => history.push("/device-map")}/>
        </Route>
     </IonRouterOutlet>
    </IonPage>
  );
};
