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

type Props = {
  onBack: () => void;
  onCreate: (name: string, device: string) => void;
}

export const AddMap: React.FunctionComponent<Props> = (
  { onBack, onCreate }: Props
) => {
  const [name, setName] = React.useState('');
  const [device, setDevice] = React.useState('device-full-size');
  const complete = (name.trim() != '') && (device.trim() != '');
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
                <IonSelect label="Device type"
                           labelPlacement="stacked"
                           value={device}
                           onIonChange={e => setDevice(e.detail.value)}>
                  <IonSelectOption value="device-full-size">Full prototype</IonSelectOption>
                  <IonSelectOption value="device-mini">Mini prototype</IonSelectOption>
                </IonSelect>
              </IonItem>
            </IonList>
          </IonCardContent>
        </IonCard>
        <IonCard>
          <IonCardContent>
            <IonButton expand="block"
              disabled={!complete}
              onClick={() => onCreate(name, device)}>Create Map</IonButton>
          </IonCardContent>
        </IonCard>
      </IonContent>
    </>
  );
};
