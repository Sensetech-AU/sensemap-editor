/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React, { useEffect, useState } from 'react';
import {
  useParams
} from 'react-router';
import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import { arrowBackOutline } from 'ionicons/icons';

import { Simulator } from './Simulator';
import * as Model from '../../lib/model/devicemap';
import * as Storage from '../../lib/storage';
import { UUID } from '../../lib/uuid';

import './MapView.css'

interface Props {
  store: Storage.Store<Model.Map>;
  onUpdate: (map: Model.Map) => void;
  onBack: () => void;
}

interface Params {
  id: UUID;
}

export const MapView: React.FunctionComponent<Props> = (
  { store, onUpdate, onBack }: Props
) => {
  const { id } = useParams<Params>();
  const [map, setMap] = useState<Model.Map | null>(null);

  React.useEffect(() => {
    let ignore = false;
    async function init() {
      if (!ignore) {
        setMap(await store.load(id));
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, [id]);

  function setName(name: string | null) {
    if (map != null) {
      map.name = name;
      map.updateLabel();
      onUpdate(map);
    }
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
            <IonInput value={map?.name || ""}
                      placeholder="Map name"
                      onIonInput={e => setName(e.detail.value || null)}/>
          </IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent color="light" className="ion-padding">
        <IonCard>
          <IonCardContent>
            { map && <Simulator map={map} onUpdate={onUpdate}/> }
          </IonCardContent>
        </IonCard>
      </IonContent>
    </>
  );
};
