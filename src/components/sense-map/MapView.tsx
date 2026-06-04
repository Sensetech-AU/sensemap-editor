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
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import { arrowBackOutline } from 'ionicons/icons';

import * as Model from '../../lib/model/sensemap';
import * as Storage from '../../lib/storage';
import { UUID } from '../../lib/util';

import { SenseMap } from './SenseMap';


interface Props {
  store: Storage.Store<Model.SenseMap>;
  onUpdate: (map: Model.SenseMap) => void;
  onBack: () => void;
}

interface Params {
  id: UUID;
}

export const MapView: React.FunctionComponent<Props> = (
  { store, onUpdate, onBack }: Props
) => {
  const { id } = Router.useParams<Params>();
  const [ map, setMap ] = React.useState<Model.SenseMap | null>(null);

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
            {map != null ? <SenseMap map={map} onUpdate={onUpdate}/> : null }
          </IonCardContent>
        </IonCard>
      </IonContent>
    </>
  );
};
