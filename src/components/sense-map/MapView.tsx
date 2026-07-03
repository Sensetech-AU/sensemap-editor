/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';
import * as Router from 'react-router';
import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCol,
  IonContent,
  IonGrid,
  IonHeader,
  IonIcon,
  IonInput,
  IonRow,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import { arrowBackOutline } from 'ionicons/icons';

import * as Context from '../../context';
import * as DeviceConfig from '../device-config/device-config';
import * as DeviceMap from '../../lib/model/device-map';
import * as SenseMap from '../../lib/model/sense-map';
import { UUID } from '../../lib/uuid';

import { FloorPlan } from './FloorPlan';
import { Simulator } from '../device-map/Simulator';

import './MapView.css'


interface Props {
  onUpdate: (map: SenseMap.Map) => void;
  onBack: () => void;
}


interface Params {
  id: UUID;
}


export const MapView: React.FunctionComponent<Props> = ({
  onUpdate,
  onBack
}: Props) => {
  const app = React.useContext(Context.AppContext);
  const { id } = Router.useParams<Params>();
  const [
    senseMap,
    setSenseMap
  ] = React.useState<SenseMap.Map | null>(null);
  const [
    selectedLevel,
    setSelectedLevel
  ] = React.useState<SenseMap.Level | null>(null);

  const [
    deviceConfig,
    setDeviceConfig
  ] = React.useState<DeviceConfig.Config | null>(null);
  const [
    deviceMap,
    setDeviceMap
  ] = React.useState<DeviceMap.Map | null>(null);

  React.useEffect(() => {
    let ignore = false;
    async function init() {
      if (!ignore) {
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, [id]);

  React.useEffect(() => {
    let ignore = false;
    async function init() {
      const senseMap = await app.senseMaps.load(id);
      const defaultConfig = await app.getDefaultConfig();
      const deviceMap = new DeviceMap.Map(
        senseMap.name || '',
        defaultConfig.dimensions
      );
      if (deviceMap.canLabel) {
        deviceMap.drawLabel();
      }
      if (!ignore) {
        setSenseMap(senseMap);
        setSelectedLevel(senseMap.levels[0]);
        setDeviceConfig(defaultConfig);
        setDeviceMap(deviceMap);
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, []);

  function setName(name: string | null) {
    if (senseMap != null && deviceConfig != null) {
      senseMap.name = name;

      const deviceMap = new DeviceMap.Map(
        senseMap.name || '',
        deviceConfig.dimensions
      );
      if (deviceMap.canLabel) {
        deviceMap.drawLabel();
      }

      onUpdate(senseMap);
      setDeviceMap(deviceMap);
    }
  }

  const levelItems = senseMap != null
    ? senseMap.levels.map(l => (
      <IonSelectOption key={l.id} value={l}>{ l.name }</IonSelectOption>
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
          <IonTitle>
            <IonInput value={senseMap?.name || ""}
                      placeholder="Map name"
                      onIonInput={e => setName(e.detail.value || null)}/>
          </IonTitle>
          <IonButtons slot="end">
            <IonSelect aria-label="Level"
                       value={selectedLevel}
                       onIonChange={e => setSelectedLevel(e.detail.value)}>
              { levelItems }
            </IonSelect>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent color="light" className="sense-map-view ion-padding">
        <IonGrid>
          <IonRow>
            <IonCol size="12" size-md="6">
              <IonCard className="map-panel">
                <IonCardContent>
                  {senseMap != null && selectedLevel != null
                    ? <FloorPlan map={senseMap}
                                 level={selectedLevel}
                                 onUpdate={onUpdate}/>
                    : null }
                </IonCardContent>
              </IonCard>
            </IonCol>
            <IonCol size="12" size-md="6">
              <IonCard className="map-panel">
                <IonCardContent>
                  {deviceMap != null
                    ? <Simulator map={deviceMap}/>
                    : null }
                </IonCardContent>
              </IonCard>
            </IonCol>
          </IonRow>
        </IonGrid>
      </IonContent>
    </>
  );
};
