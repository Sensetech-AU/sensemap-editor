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
} from '@ionic/react';
import { arrowBackOutline } from 'ionicons/icons';

import "./AddMap.css";

type Props = {
  onBack: () => void;
  onCreate: (name: string) => void;
}

export const AddMap: React.FunctionComponent<Props> = (
  { onBack, onCreate }: Props
) => {
  const [name, setName] = React.useState('');
  const [address, setAddress] = React.useState('');
  const complete = (name.trim() != '');
  return (
    <>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton aria-label="Go back" onClick={() => onBack()}>
              <IonIcon icon={arrowBackOutline}/>
            </IonButton>
          </IonButtons>
          <IonTitle>Create map</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <IonList>
          <IonItem>
            <IonInput label="Map name"
                      labelPlacement="stacked"
                      value={name}
                      onIonInput={e => setName(e.detail.value || '')}
                      placeholder="Home"/>
          </IonItem>
          <IonItem>
            <IonInput label="Address"
                      labelPlacement="stacked"
                      value={address}
                      onIonInput={e => setAddress(e.detail.value || '')}
                      placeholder="1 Pitt Street, Sydney"/>
          </IonItem>
          <IonItem>
             <IonButton
              disabled={!complete}
              onClick={() => onCreate(name)}>Create New Map</IonButton>
          </IonItem>
        </IonList>
      </IonContent>
    </>
  );
};
