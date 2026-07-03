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
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { arrowBackOutline } from 'ionicons/icons';

type Props = {
  onBack: () => void;
  onCreate: (name: string, rows: number, columns: number) => void;
}

export const AddConfig: React.FunctionComponent<Props> = (
  { onBack, onCreate }: Props
) => {
  const [name, setName] = React.useState('');
  const [columns, setColumns] = React.useState('');
  const [rows, setRows] = React.useState('');
  const complete = (
    (name.trim() != '') &&
      !isNaN(parseInt(columns)) &&
      !isNaN(parseInt(rows))
  );

  function create() {
    onCreate(name, parseInt(columns), parseInt(rows));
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
          <IonTitle>Create device config</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent color="light" className="ion-padding">
        <IonCard>
          <IonCardContent>
            <IonList>
              <IonItem>
                <IonInput label="Config name"
                          labelPlacement="stacked"
                          value={name}
                          onIonInput={e => setName(e.detail.value || '')}
                          placeholder=""/>
              </IonItem>
              <IonItem>
                <IonInput label="Pin columns"
                          labelPlacement="stacked"
                          type="number"
                          value={columns}
                          onIonChange={e => setColumns(e.detail.value || '')}/>
              </IonItem>
              <IonItem>
                <IonInput label="Pin rows"
                          labelPlacement="stacked"
                          type="number"
                          value={rows}
                          onIonChange={e => setRows(e.detail.value || '')}/>
              </IonItem>
            </IonList>
          </IonCardContent>
        </IonCard>
        <IonCard>
          <IonCardContent>
            <IonButton expand="block"
              disabled={!complete}
              onClick={create}>Create Config</IonButton>
          </IonCardContent>
        </IonCard>
      </IonContent>
    </>
  );
};
