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
import * as DeviceMap from '../lib/model/device-map';

import { AddConfig } from '../components/device-config/AddConfig';
import { Config } from '../components/device-config/device-config';
import { ConfigList } from '../components/device-config/ConfigList';


export const DeviceConfig: React.FunctionComponent = () => {
  const app = React.useContext(Context.AppContext);
  const [configList, setConfigList] = React.useState<Config[]>([]);
  const history = useHistory();

  React.useEffect(() => {
    let ignore = false;
    async function init() {
      if (!ignore) {
        setConfigList(await app.listDeviceConfigs());
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, []);

  async function addConfig(name: string, pinColumns: number, pinRows: number) {
    const config = new Config(
      name,
      new DeviceMap.DeviceDimensions(pinColumns, pinRows)
    );

    await app.deviceConfigs.create(config);
    setConfigList(await app.deviceConfigs.list());
    history.push('/device-config');
  }

  async function updateConfig(config: Config) {
    await app.deviceConfigs.update(config);
    setConfigList(await app.deviceConfigs.list());
  }

  async function deleteConfigs(configs: Config[]) {
    for (const config of configs) {
      await app.deviceConfigs.remove(config.id);
    }
    setConfigList(await app.deviceConfigs.list());
  }

  return (
    <IonPage className="device-config-page">
      <IonRouterOutlet>
        <Route exact path={'/device-config'}>
           <ConfigList configs={configList}
                       onNew={() => history.push("/device-config/add")}
                       onUpdate={updateConfig}
                       onDelete={deleteConfigs}
                       onBack={() => history.push("/")}/>
        </Route>
        <Route exact path={'/device-config/add'}>
          <AddConfig onCreate={addConfig}
                     onBack={() => history.goBack()}/>
        </Route>
     </IonRouterOutlet>
    </IonPage>
  );
};
