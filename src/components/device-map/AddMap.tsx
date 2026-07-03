/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';
import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonInput,
  IonList,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { arrowBackOutline } from 'ionicons/icons';

import * as Context from '../../context';
import * as DeviceConfig from '../device-config/device-config';


type Props = {
  onBack: () => void;
  onCreate: (name: string, config: DeviceConfig.Config) => void;
}


export const AddMap: React.FunctionComponent<Props> = (
  { onBack, onCreate }: Props
) => {
  const app = React.useContext(Context.AppContext);
  const [name, setName] = React.useState('');
  const [
    deviceConfig,
    setDeviceConfig
  ] = React.useState<DeviceConfig.Config | null>(null);
  const [
    deviceConfigs,
    setDeviceConfigs
  ] = React.useState<DeviceConfig.Config[]>([]);
  const complete = (name.trim() != '') && (deviceConfig != null);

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

  function create() {
    if (complete) {
      onCreate(name, deviceConfig);
    }
  }

  const options = deviceConfigs.map(
    config => (
      <IonSelectOption key={config.id}
                       value={config}>{config.name}</IonSelectOption>
    )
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
          <IonTitle>Create device map</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent color="light" className="ion-padding">
        <IonCard>
          <IonCardContent>
            <IonList>
              <IonItem>
                <IonInput label="Map name"
                          labelPlacement="stacked"
                          value={name}
                          onIonInput={e => setName(e.detail.value || '')}
                          placeholder="Home"/>
              </IonItem>
              <IonItem>
                <IonSelect label="Device config"
                           labelPlacement="stacked"
                           compareWith={(a, b) => a.id == b.id}
                           value={deviceConfig}
                           onIonChange={e => setDeviceConfig(e.detail.value)}>
                  { options }
                </IonSelect>
              </IonItem>
            </IonList>
          </IonCardContent>
        </IonCard>
        <IonCard>
          <IonCardContent>
            <IonButton expand="block"
                       disabled={!complete}
                       onClick={() => create()}>Create Map</IonButton>
          </IonCardContent>
        </IonCard>
      </IonContent>
    </>
  );
};
