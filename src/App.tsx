/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';
import { Redirect, Route } from 'react-router-dom';
import {
  IonApp,
  IonContent,
  IonLoading,
  IonPage,
  IonRouterOutlet,
  setupIonicReact
} from '@ionic/react';
import {
  IonReactRouter
} from '@ionic/react-router';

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

// Call before any other React/Ionic code is executed
setupIonicReact();

import * as Context from './context';
import * as Connection from './lib/connection';

import { Home } from './pages/Home';
import { DeviceConfig as DeviceConfigPage } from './pages/DeviceConfig';
import { DeviceMap as DeviceMapPage } from './pages/DeviceMap';
import { SenseMap as SenseMapPage } from './pages/SenseMap';

import { logger } from './lib/logging';


export const App: React.FunctionComponent = () => {
  const rawContext = React.useContext(Context.AppContext);
  const [context, setContext] = React.useState<Context.AppContextType | null>(
    null
  );
  const [device, setDevice] = React.useState<Connection.Device | null>(
    null
  );

  React.useEffect(() => {
    let ignore = false;
    async function init() {
      logger.info('Initialising app context');
      if (!rawContext.isInitialised) {
        await rawContext._initialise();
      }
      logger.info(
        `Have Web Serial support: ${rawContext.connectionManager != null}`
      );
      if (!ignore) {
        setContext(rawContext);
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, [rawContext]);

  const content = (context == null)
    ? (
      <IonPage>
        <IonContent color="light" className="ion-padding">
          <IonLoading message="Initialising..."/>
        </IonContent>
      </IonPage>
    ) : (
      <Context.AppContext value={context}>
        <IonReactRouter>
          <IonRouterOutlet>
            <Route exact path="/home">
              <Home onSetDevice={setDevice}/>
            </Route>
            <Route exact path="/">
              <Redirect to="/home" />
            </Route>
            <Route path="/sense-map">
              <Context.DeviceContext value={device}>
                <SenseMapPage/>
              </Context.DeviceContext>
            </Route>
            <Route path="/device-map">
              <Context.DeviceContext value={device}>
                <DeviceMapPage/>
              </Context.DeviceContext>
            </Route>
            <Route path="/device-config">
              <DeviceConfigPage/>
            </Route>
          </IonRouterOutlet>
        </IonReactRouter>
      </Context.AppContext>
    );

  return <IonApp>{content}</IonApp>
};
