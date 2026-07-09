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
  IonIcon,
  IonItem,
  IonInput,
  IonList,
  IonTitle,
  IonToolbar,
  IonSelect,
  IonSelectOption,
} from '@ionic/react';
import { arrowBackOutline } from 'ionicons/icons';

import * as Context from '../../context';
import * as Demo from '../../lib/model/demo';
import * as DeviceConfig from '../device-config/device-config';
import * as DeviceMap from '../../lib/model/device-map';
import * as DeviceMapLayout from '../../lib/layout/device-map-service';
import * as SenseMap from '../../lib/model/sense-map';

import "./AddMap.css";
import { logger } from '../../lib/logging';


type Props = {
  onBack: () => void;
  onCreate: (map: SenseMap.Map) => void;
}


export const AddMap: React.FunctionComponent<Props> = (
  { onBack, onCreate }: Props
) => {
  const app = React.useContext(Context.AppContext);
  const [name, setName] = React.useState('');
  const [selectedMap, setSelectedMap] = React.useState<SenseMap.Map | null>(null);
  const [stockMaps, setStockMaps] = React.useState<SenseMap.Map[]>([]);
  const [
    deviceConfig,
    setDeviceConfig
  ] = React.useState<DeviceConfig.Config | null>(null);
  const [
    deviceConfigs,
    setDeviceConfigs
  ] = React.useState<DeviceConfig.Config[] | null>([]);
  const complete = (name.trim() != '');

  React.useEffect(() => {
    const maps =  Demo.buildStockSensemaps();
    setStockMaps(maps);
    setSelectedMap(maps[0]);
  }, []);

  React.useEffect(() => {
    let ignore = false;
    async function init() {
      const defaultConfig = await app.getDefaultConfig();
      const allConfig = await app.listDeviceConfigs();
      if (!ignore) {
        setDeviceConfig(defaultConfig);
        setDeviceConfigs(allConfig);
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, []);

  async function createMap() {
    const map = selectedMap;
    if (map != null && deviceConfig != null) {
      map.name = name;

      const layout = new DeviceMapLayout.LayoutService(
        deviceConfig.dimensions
      );
      for (const level of map.levels) {
        try {
          level.deviceMap = await layout.layoutRegion(map, level);
        } catch (e) {
          logger.error(`Error laying out ${level} into device map: ${e}`);
        }
        for (const room of level.rooms) {
          try {
            room.deviceMap = await layout.layoutRegion(map, room);
          } catch (e) {
            logger.error(`Error laying out ${room} into device map: ${e}`);
          }
        }
      }

      onCreate(map);
    }
  }

  const stockMapItems = stockMaps.map(
    map => (
      <IonSelectOption key={map.id} value={map}>{ map.name }</IonSelectOption>
    )
  );
  const configItems = deviceConfigs
    ? deviceConfigs.map(c => (
      <IonSelectOption key={c.id} value={c}>{ c.name }</IonSelectOption>
    ))
    : null;

  return (
    <>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton aria-label="Go back" onClick={() => onBack()}>
              <IonIcon icon={arrowBackOutline}/>
            </IonButton>
          </IonButtons>
          <IonTitle>Create From Floor Plan</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <IonList>
          <IonItem>
            <IonInput label="Floor plan name"
                      labelPlacement="stacked"
                      value={name}
                      onIonInput={e => setName(e.detail.value || '')}
                      placeholder="Home"/>
          </IonItem>
          <IonItem>
            <IonSelect label="Stock floor plan"
                       labelPlacement="stacked"
                       compareWith={(a, b) => a.id == b.id}
                       value={selectedMap}
                       onIonChange={e => setSelectedMap(e.detail.value)}>
              { stockMapItems }
            </IonSelect>
          </IonItem>
          <IonItem>
            <IonSelect label="Device config"
                       labelPlacement="stacked"
                       compareWith={(a, b) => a.id == b.id}
                       value={deviceConfig}
                       onIonChange={e => setDeviceConfig(e.detail.value)}>
              { configItems }
            </IonSelect>
          </IonItem>
          <IonItem>
             <IonButton
              disabled={!complete}
              onClick={() => createMap()}>Create</IonButton>
          </IonItem>
        </IonList>
      </IonContent>
    </>
  );
};
