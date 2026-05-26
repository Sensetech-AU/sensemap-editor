/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';
import { Redirect, Route } from 'react-router-dom';
import { IonApp, IonRouterOutlet, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';

/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';

/* Basic CSS for apps built with Ionic */
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';

/* Optional CSS utils that can be commented out */
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';

/* Dark mode */
import '@ionic/react/css/palettes/dark.system.css';

/* Theme variables */
import './theme/variables.css';

import * as DeviceMapModel from './lib/model/devicemap';
import * as SenseMapModel from './lib/model/sensemap';
import * as Storage from './lib/storage';

import Home from './pages/Home';
import { DeviceMap } from './pages/DeviceMap';
import { SenseMap } from './pages/SenseMap';


setupIonicReact();

export const App: React.FunctionComponent = () => {
  const [senseMapStore, setSenseMapStore] =
    React.useState<Storage.Store<SenseMapModel.SenseMap> | null>(null);
  const [deviceMapStore, setDeviceMapStore] =
    React.useState<Storage.Store<DeviceMapModel.DeviceMap> | null>(null);

  React.useEffect(() => {
    const store = new Storage.IndexDbStore<SenseMapModel.SenseMap>(
      SenseMapModel.SenseMap
    );
    let ignore = false;

    async function init() {
      if (!ignore && !store.isInitialised) {
        await store.initialise(window.indexedDB);
      }
      if (!ignore) {
        setSenseMapStore(store);
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, []);

  React.useEffect(() => {
    const store = new Storage.IndexDbStore<DeviceMapModel.DeviceMap>(
      DeviceMapModel.DeviceMap
    );
    let ignore = false;

    async function init() {
      if (!ignore && !store.isInitialised) {
        await store.initialise(window.indexedDB);
      }
      if (!ignore) {
        setDeviceMapStore(store);
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <IonApp>
      <IonReactRouter>
        <IonRouterOutlet>
          <Route exact path="/home">
            <Home senseMapStore={senseMapStore}
                  deviceMapStore={deviceMapStore}/>
          </Route>
          <Route exact path="/">
            <Redirect to="/home" />
          </Route>
          <Route path="/sense-map">
            { senseMapStore != null &&
              <SenseMap store={senseMapStore}/> }
          </Route>
          <Route path="/device-map">
            { deviceMapStore != null &&
              <DeviceMap store={deviceMapStore}/> }
          </Route>
        </IonRouterOutlet>
      </IonReactRouter>
    </IonApp>
  )
};
