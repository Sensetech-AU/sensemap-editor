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
  IonCheckbox,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import {
  addOutline,
  arrowBackOutline,
  checkmarkOutline,
  trashOutline
} from 'ionicons/icons';

import * as DeviceMap from '../../lib/model/devicemap';


type Props = {
  maps: DeviceMap.Map[];
  onOpen: (map: DeviceMap.Map) => void;
  onNew: () => void;
  onDelete: (selected: DeviceMap.Map[]) => void;
  onBack: () => void;
}

export const MapList: React.FunctionComponent<Props> = (
  { maps,
    onOpen,
    onNew,
    onDelete,
    onBack
  }: Props
) => {
  const [isSelectionMode, setSelectionMode] = React.useState<boolean>(false);
  const [selectedMaps, setSelectedMaps] = React.useState<DeviceMap.Map[]>([]);

  function toggleSelection(map: DeviceMap.Map) {
    if (isSelectionMode) {
      const updatedSelection = selectedMaps.includes(map)
        ? selectedMaps.filter(m => m != map)
        : selectedMaps.concat([map]);
      setSelectedMaps(updatedSelection);
      if (updatedSelection.length == 0) {
        setSelectionMode(false);
      }
    } else {
      onOpen(map);
    }
  }

  function deleteSelected() {
    setSelectionMode(false);
    setSelectedMaps([]);
    onDelete(selectedMaps);
  }

  const cards = maps.length == 0
    ? (
      <IonItem button
               detail={true}
               lines="none"
               onClick={() => onNew() }>
        <IonLabel>Create a map to get started</IonLabel>
      </IonItem>
    )
    : maps.map(
    map => {
      let device = 'Custom';
      if (DeviceMap.DefaultDimensions.matches(map)) {
        device = 'Full size';
      } else if (DeviceMap.MiniDimensions.matches(map)) {
        device = 'Mini';
      }
      let isSelected = selectedMaps.includes(map);
      return (
        <IonItem key={map.id}
                 button
                 lines="none"
                 detail={!isSelectionMode}
                 onClick={() => toggleSelection(map) }>
          { isSelectionMode &&
            <IonCheckbox slot="start"
                         checked={isSelected}
                         aria-label="Select map"/>
          }
          <IonLabel>
            <p>
              <b>{ map.name }</b>
            </p>
            <p>{ device }</p>
          </IonLabel>
        </IonItem>
      );
    }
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
          <IonTitle color="primary">Device Maps</IonTitle>
          <IonButtons slot="end">
            { isSelectionMode &&
            <IonButton aria-label="Deleted selected maps"
                       disabled={selectedMaps.length == 0}
                       onClick={deleteSelected}>
              <IonIcon icon={trashOutline}/>
              </IonButton> }
            <IonButton aria-label="Select maps"
                       disabled={maps.length == 0}
                       onClick={() => setSelectionMode(!isSelectionMode)}>
              <IonIcon icon={checkmarkOutline}/>
            </IonButton>
            <IonButton aria-label="Create new map"
                       onClick={() => onNew()}>
              <IonIcon icon={addOutline}/>
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent color="light" className="ion-padding">
        <IonCard>
          <IonCardContent>
            { cards }
          </IonCardContent>
        </IonCard>
      </IonContent>
    </>
  );
};
