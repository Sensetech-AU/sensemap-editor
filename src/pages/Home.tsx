/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTitle,
  IonToolbar
} from '@ionic/react';

import * as Context from '../context';
import * as Connection from '../lib/connection';
import * as DeviceConfig from '../components/device-config/device-config';
import { logger } from '../lib/logging';

import { Welcome } from '../components/Welcome';

import './Home.css';

interface Props {
  onSetDevice: (device: Connection.Device | null) => void;
}

export const DeviceContext = React.createContext<Connection.Device | null>(null);

export const Home: React.FunctionComponent<Props> = ({
  onSetDevice
}) => {
  const app = React.useContext(Context.AppContext);
  const [
    device,
    setDevice
  ] = React.useState<Connection.Device | null>(null);
  const [
    deviceConfig,
    setDeviceConfig
  ] = React.useState<DeviceConfig.Config | null>(null);
  const [
    deviceConfigs,
    setDeviceConfigs
  ] = React.useState<DeviceConfig.Config[]>([]);
  const [
    isDeviceConnnecting,
    setDeviceConnecting
  ] = React.useState(false);

  React.useEffect(() => {
    let ignore = false;
    async function init() {
      const defaultConfig = await app.getDefaultConfig();
      const configs = await app.listDeviceConfigs();
      if (!ignore) {
        setDeviceConfig(defaultConfig);
        setDeviceConfigs(configs);
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, []);

  async function connectToDevice() {
    setDeviceConnecting(true);
    try {
      if (app.connectionManager != null && deviceConfig != null) {
        const devices = await app.connectionManager.enumerateDevices(
          deviceConfig.dimensions
        );
        if (devices.length > 0) {
          const device = devices[0];
          logger.info(`Found device: ${device}`);
          if (!device.connection.isOpen) {
            await device.connection.open();
          }
          setDevice(device);
          onSetDevice(device);
        } else {
          logger.info(`No devices found: ${device}`);
        }
      }
    } finally {
      setDeviceConnecting(false);
    }
  }

  async function disconnectFromDevice() {
    if (device != null) {
      await device.connection.close();
      setDevice(null);
      onSetDevice(null);
    }
  }

  let connectionButton: React.JSX.Element | null = null;
  if (app.connectionManager != null) {
    const options = deviceConfigs.map(
      config => (
        <IonSelectOption key={config.id}
                         value={config}>{config.name}</IonSelectOption>
      )
    );
    connectionButton = (device == null || !device.connection.isOpen)
      ? (
        <>
          <IonSelect aria-label="Device configuration"
                     compareWith={(a, b) => a.id == b.id}
                     value={deviceConfig}
                     onIonChange={e => setDeviceConfig(e.detail.value)}>
            { options }
          </IonSelect>
          <IonButton fill="outline" onClick={() => connectToDevice()}>
            Connect { isDeviceConnnecting ? <IonSpinner/> : null }
          </IonButton>
        </>
      ) : (
        <>
          <IonButton fill="solid" onClick={() => disconnectFromDevice()}>
            Connected
          </IonButton>
        </>
      );
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle color="primary">Sensemap</IonTitle>
          <IonButtons slot="end">
            { connectionButton }
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent color="light" className="ion-padding">
        <Welcome/>
      </IonContent>
    </IonPage>
  );
};
