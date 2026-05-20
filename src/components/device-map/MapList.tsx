/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';
import {
    IonActionSheet,
  IonButton,
  IonButtons,
  IonCheckbox,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { addOutline, checkmarkDoneOutline, checkmarkOutline, trashOutline } from 'ionicons/icons';

import * as Model from '../../lib/model';

type Props = {
  maps: Model.DeviceMap[];
  onOpen: (map: Model.DeviceMap) => void;
  onNew: () => void;
  onDelete: (selected: Model.DeviceMap[]) => void;
}

export const MapList: React.FunctionComponent<Props> = (
  { maps,
    onOpen,
    onNew,
    onDelete
  }: Props
) => {
  const [isSelectionMode, setSelectionMode] = React.useState<boolean>(false);
  const [selectedMaps, setSelectedMaps] = React.useState<Model.DeviceMap[]>([]);

  function toggleSelection(map: Model.DeviceMap) {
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
               onClick={() => onNew() }>
        <IonLabel>Create a map to get started</IonLabel>
      </IonItem>
    )
    : maps.map(
    map => {
      let device = 'Custom';
      if (map.pinColumns == 24 && map.pinRows == 38) {
        device = 'Full size';
      } else if (map.pinColumns == 5 && map.pinRows == 7) {
        device = 'Mini';
      }
      let isSelected = selectedMaps.includes(map);
      return (
        <IonItem key={map.id}
                 button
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
        <IonList inset>{ cards }</IonList>
      </IonContent>
    </>
  );
};
