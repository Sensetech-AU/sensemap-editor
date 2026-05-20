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
  IonInput,
  IonLabel,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import { arrowBackOutline } from 'ionicons/icons';

import * as Model from '../../lib/model';

type Props = {
  map: Model.DeviceMap;
  onUpdate: (map: Model.DeviceMap) => void;
  onBack: () => void;
}

export const MapView: React.FunctionComponent<Props> = (
  { map, onUpdate, onBack }: Props
) => {
  function setName(name: string | null) {
    map.name = name;
    onUpdate(map);
  }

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
            <IonInput value={map.name}
                      placeholder="Map name"
                      onIonChange={e => setName(e.detail.value || null)}/>
          </IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent color="light" className="ion-padding">
        <IonCard>
          <IonCardContent>
            <IonLabel>Device pin simulator goes here</IonLabel>
          </IonCardContent>
        </IonCard>
      </IonContent>
    </>
  );
};
