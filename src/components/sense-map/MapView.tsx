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
  IonPopover,
  IonRow,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import {
  arrowBackOutline,
  warningOutline
} from 'ionicons/icons';

import * as Context from '../../context';
import * as DeviceConfig from '../device-config/device-config';
import * as DeviceMap from '../../lib/model/device-map';
import * as DeviceMapLayout from '../../lib/layout/device-map-service';
import * as SenseMap from '../../lib/model/sense-map';
import { UUID } from '../../lib/uuid';
import { logger } from '../../lib/logging';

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
    selectedRoom,
    setSelectedRoom
  ] = React.useState<SenseMap.Room | null>(null);
  const [
    selectedRegion,
    setSelectedRegion
  ] = React.useState<SenseMap.Region | null>(null);

  const [
    deviceConfig,
    setDeviceConfig
  ] = React.useState<DeviceConfig.Config | null>(null);
  const [
    deviceConfigs,
    setDeviceConfigs
  ] = React.useState<DeviceConfig.Config[]>([]);
  const [
    deviceMap,
    setDeviceMap
  ] = React.useState<DeviceMap.Map | null>(null);
  const [
    layoutError,
    setLayoutError
  ] = React.useState<Error | null>(null);

  React.useEffect(() => {
    let ignore = false;
    async function init() {
      const senseMap = await app.senseMaps.load(id);
      const defaultConfig = await app.getDefaultConfig();
      const allConfig = await app.listDeviceConfigs();
      if (!ignore) {
        setDeviceConfig(defaultConfig);
        setDeviceConfigs(allConfig);
        setSenseMap(senseMap);
        selectLevel(senseMap.levels[0]);
        displayRegion(
          senseMap.levels[0],
          senseMap,
          defaultConfig,
          allConfig
        );
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, [id]);

  function setName(name: string | null) {
    if (senseMap != null && deviceConfig != null) {
      senseMap.name = name;
      onUpdate(senseMap);
      displayRegion(selectedRegion);
    }
  }

  function selectLevel(level: SenseMap.Level | null) {
    setSelectedLevel(level);
    setSelectedRoom(null);
    displayRegion(level);
  }

  function selectRoom(room: SenseMap.Room | null) {
    // if the given room is already selected, zoom out to the overview instead
    if (room != null && room != selectedRoom) {
      setSelectedRoom(room);
      displayRegion(room);
    } else {
      setSelectedRoom(null);
      displayRegion(selectedLevel);
    }
  }

  async function displayRegion(region: SenseMap.Region | null,
                               map?: SenseMap.Map | null,
                               config?: DeviceConfig.Config | null,
                               allConfig?: DeviceConfig.Config[]) {
    if (map === undefined) {
      map = senseMap;
    }
    if (config === undefined) {
      config = deviceConfig;
    }
    if (allConfig === undefined) {
      allConfig = deviceConfigs;
    }
    if (region != null && map != null && config != null) {
      if (region.deviceMap != null) {
        const deviceMap = region.deviceMap;
        setDeviceConfig(
          allConfig.find(c => c.dimensions.matches(deviceMap)) || null
        );
      }
      setDeviceMap(region.deviceMap);
    }
    setSelectedRegion(region);
  }

  async function regenerateDeviceMaps() {
    if (senseMap != null && selectedRegion != null && deviceConfig != null) {
      const layout = new DeviceMapLayout.LayoutService(
        deviceConfig.dimensions
      );
      for (const level of senseMap.levels) {
        try {
          level.deviceMap = await layout.layoutRegion(senseMap, level);
        } catch (e) {
          logger.error(`Error laying out ${level} into device map: ${e}`);
          if (e instanceof Error) {
            setLayoutError(e);
          }
        }
        for (const room of level.rooms) {
          try {
            room.deviceMap = await layout.layoutRegion(senseMap, room);
          } catch (e) {
            logger.error(`Error laying out ${room} into device map: ${e}`);
            if (e instanceof Error) {
              setLayoutError(e);
            }
          }
        }
      }
      onUpdate(senseMap);
      displayRegion(selectedRegion);
    }
  }

  const levelItems = senseMap != null
    ? senseMap.levels.map(l => (
      <IonSelectOption key={l.id} value={l}>{ l.name }</IonSelectOption>
    ))
    : null;

  const roomItems = [
    <IonSelectOption key={''} value={null}>Overview</IonSelectOption>
  ];
  if (selectedLevel != null) {
    roomItems.splice(
      1, 0,
      ...selectedLevel.rooms.map(r => (
        <IonSelectOption key={r.id} value={r}>{ r.name }</IonSelectOption>
      ))
    );
  }

  const configItems = deviceConfigs &&
    deviceConfigs.map(c => (
      <IonSelectOption key={c.id} value={c}>{ c.name }</IonSelectOption>
    ));

  const layoutErrorToast = layoutError && (
    <>
      <IonButton id="layout-error-button" color="danger">
        <IonIcon aria-label="Layout warning" icon={warningOutline}/>
      </IonButton>
      <IonPopover trigger="layout-error-button" triggerAction="click">
        <IonContent class="ion-padding">
          {`Device layout failed: ${layoutError}` }
        </IonContent>
      </IonPopover>
    </>
  );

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
                       onIonChange={e => selectLevel(e.detail.value)}>
              { levelItems }
            </IonSelect>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent color="light" className="sense-map-view ion-padding">
        <IonGrid>
          <IonRow>
            <IonCol size="12" size-md="6">
              {senseMap != null && selectedRegion != null &&
                <>
                  <IonCard className="map-panel">
                    <IonCardContent>
                      <IonSelect aria-label="Room"
                                 value={selectedRoom}
                                 onIonChange={e => selectRoom(e.detail.value)}>
                       { roomItems }
                      </IonSelect>
                      <FloorPlan region={selectedRegion}
                                 onSelect={selectRoom}/>
                    </IonCardContent>
                  </IonCard>
                </>
              }
            </IonCol>
            <IonCol size="12" size-md="6">
              <IonCard className="map-panel">
                 <IonCardContent>
                  <div className="device-config">
                    <IonSelect aria-label="Device config"
                               compareWith={(a, b) => a?.id == b?.id}
                               value={deviceConfig}
                               onIonChange={e => setDeviceConfig(e.detail.value)}>
                      { configItems }
                    </IonSelect>
                    {layoutErrorToast}
                    <IonButton onClick={regenerateDeviceMaps}>Rebuild</IonButton>
                  </div>
                  {senseMap != null && deviceMap != null
                    ? <Simulator map={deviceMap}
                                 onUpdate={() => onUpdate(senseMap)}/>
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
