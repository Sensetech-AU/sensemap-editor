/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';
import { IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonPage, IonSelect, IonSelectOption, IonSpinner, IonTitle, IonToolbar } from '@ionic/react';
import { Temporal } from 'temporal-polyfill-lite';

import * as Connection from '../lib/connection';
import * as DeviceMap from '../lib/model/device-map';
import * as SenseMap from '../lib/model/sense-map';
import * as Storage from '../lib/storage';

import { Welcome } from '../components/Welcome';
import './Home.css';
import { logger } from '../lib/logging';

interface Props {
  senseMapStore: Storage.Store<SenseMap.Map> | null;
  deviceMapStore: Storage.Store<DeviceMap.Map> | null;
  connectionManager: Connection.Manager | null;
  onSetDevice: (device: Connection.Device | null) => void;
}

export const DeviceContext = React.createContext<Connection.Device | null>(null);

export const Home: React.FunctionComponent<Props> = ({
  senseMapStore,
  deviceMapStore,
  connectionManager,
  onSetDevice
}) => {
  const [senseMapList, setSenseMapList] = React.useState<SenseMap.Map[]>([]);
  const [deviceMapList, setDeviceMapList] = React.useState<DeviceMap.Map[]>([]);
  const [device, setDevice] = React.useState<Connection.Device | null>(null);
  const [deviceType, setDeviceType] = React.useState('device-mini');
  const [isDeviceConnnecting, setDeviceConnecting] = React.useState(false);

  React.useEffect(() => {
    let ignore = false;
    async function init(store: Storage.Store<SenseMap.Map>) {
      if (!ignore) {
        const maps = await store.list();
        setSenseMapList(
          maps.toSorted((a, b) => Temporal.Instant.compare(
            b.updatedAt, a.updatedAt
          ))
        );
      }
    }
    if (senseMapStore != null) {
      init(senseMapStore);
    }
    return () => {
      ignore = true;
    };
  }, [senseMapStore]);

  React.useEffect(() => {
    let ignore = false;
    async function init(store: Storage.Store<DeviceMap.Map>) {
      if (!ignore) {
        const maps = await store.list();
        setDeviceMapList(
          maps.toSorted((a, b) => Temporal.Instant.compare(
            b.updatedAt, a.updatedAt
          ))
        );
      }
    }
    if (deviceMapStore != null) {
      init(deviceMapStore);
    }
    return () => {
      ignore = true;
    };
  }, [deviceMapStore]);

  async function connectToDevice() {
    setDeviceConnecting(true);
    try {
      if (connectionManager != null) {
        let configuration = DeviceMap.DefaultDimensions;
        if (deviceType == 'device-mini') {
          configuration = DeviceMap.MiniDimensions;
        }
        const devices = await connectionManager.enumerateDevices(
          configuration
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
  if (connectionManager != null) {
    connectionButton = (device == null || !device.connection.isOpen)
      ? (
        <>
          <IonSelect aria-label="Device type"
                     value={deviceType}
                     onIonChange={e => setDeviceType(e.detail.value)}>
            <IonSelectOption value="device-full-size">Full prototype</IonSelectOption>
            <IonSelectOption value="device-mini">Mini prototype</IonSelectOption>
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
        <Welcome senseMaps={senseMapList} deviceMaps={deviceMapList}/>
      </IonContent>
    </IonPage>
  );
};
