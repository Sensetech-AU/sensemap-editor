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

import * as Demo from '../../lib/model/demo';
import * as SenseMap from '../../lib/model/sense-map';

import "./AddMap.css";


type Props = {
  onBack: () => void;
  onCreate: (map: SenseMap.Map) => void;
}


export const AddMap: React.FunctionComponent<Props> = (
  { onBack, onCreate }: Props
) => {
  const [name, setName] = React.useState('');
  const [stockMaps, _] = React.useState(Demo.buildStockSensemaps());
  const [stockId, setStockId] = React.useState(stockMaps[0].id);
  const complete = (name.trim() != '');

  function createMap() {
    const map = stockMaps.find(m => m.id == stockId);
    if (map === undefined) {
      throw Error(`Stock map ${stockId} not found`);
    }
    map.name = name;
    onCreate(map);
  }

  const stockMapItems = stockMaps.map(
    m => (
      <IonSelectOption key={m.id} value={m.id}>{ m.name }</IonSelectOption>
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
            <IonSelect label="Stock map"
                       labelPlacement="stacked"
                       value={stockId}
                       onIonChange={e => setStockId(e.detail.value)}>
              { stockMapItems }
            </IonSelect>
          </IonItem>
          <IonItem>
             <IonButton
              disabled={!complete}
              onClick={() => createMap()}>Create New Map</IonButton>
          </IonItem>
        </IonList>
      </IonContent>
    </>
  );
};
