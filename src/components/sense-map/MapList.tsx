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

import * as Context from '../../context';
import * as SenseMap from '../../lib/model/sense-map';
import { Temporal } from 'temporal-polyfill-lite';
import { logger } from '../../lib/logging';


type Props = {
  maps: SenseMap.Map[];
  onOpen: (map: SenseMap.Map) => void;
  onNew: () => void;
  onDelete: (selected: SenseMap.Map[]) => void;
  onBack: () => void;
}


export const MapList: React.FunctionComponent<Props> = ({
  maps,
  onOpen,
  onNew,
  onDelete,
  onBack
}: Props) => {
  const app = React.useContext(Context.AppContext);
  const [isSelectionMode, setSelectionMode] = React.useState<boolean>(false);
  const [selectedMaps, setSelectedMaps] = React.useState<SenseMap.Map[]>([]);
  const [isImporting, setIsImporting] = React.useState<boolean>(false);
  const [isExporting, setIsExporting] = React.useState<boolean>(false);

  function toggleSelection(map: SenseMap.Map) {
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
        <IonLabel>Create a floor plan to get started</IonLabel>
      </IonItem>
    )
    : maps.map(
    map => {
      let isSelected = selectedMaps.includes(map);
      return (
        <IonItem key={map.id}
                 button
                 detail={!isSelectionMode}
                 lines="none"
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
          </IonLabel>
        </IonItem>
      );
    }
  );

  async function importMaps() {
    setIsImporting(true);

    const input = document.createElement('INPUT') as HTMLInputElement;
    input.style.display = 'none';
    input.type = 'file';
    input.accept = '.json,application/json';
    document.body.appendChild(input);
    input.onchange = async () => {
      if (input.files && input.files.length == 1) {
        try {
          const json = await input.files[0].text();
          const marshalled = JSON.parse(json);
          await app.senseMaps.import(marshalled);
          window.location.reload(); // Crappy but effective
        } catch (e) {
          logger.error(e);
        }
      }
      document.body.removeChild(input);
      setIsImporting(false);
    };
    input.oncancel = () => {
      setIsImporting(false);
    }
    input.click();
  }

  async function exportMaps() {
    setIsExporting(true);
    const timestamp = Temporal.Now.plainDateTimeISO();
    const jsonText = JSON.stringify(await app.senseMaps.export());
    const jsonData = new TextEncoder().encode(jsonText.toWellFormed());
    const jsonBlob = new Blob([jsonData]);
    const jsonUrl = URL.createObjectURL(jsonBlob);
    const link = document.createElement('A') as HTMLAnchorElement;
    link.style.display = 'none';
    link.href = jsonUrl;
    link.download = `Floor plans ${timestamp.toString()}.json`;
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(jsonUrl);
      setIsExporting(false);
    }, 200);
  }

  const importButton = !isImporting
    ? <IonButton onClick={importMaps}>Import</IonButton>
    : <IonButton disabled={true}>Importing...</IonButton>;

  const exportButton = !isExporting
    ? <IonButton onClick={exportMaps}>Export</IonButton>
    : <IonButton disabled={true}>Exporting...</IonButton>;

  return (
    <>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton aria-label="Go back" onClick={() => onBack()}>
              <IonIcon icon={arrowBackOutline}/>
            </IonButton>
          </IonButtons>
          <IonTitle color="primary">Floor Plans</IonTitle>
          <IonButtons slot="end">
            { isSelectionMode &&
            <IonButton aria-label="Deleted selected floor plans"
                       disabled={selectedMaps.length == 0}
                       onClick={deleteSelected}>
              <IonIcon icon={trashOutline}/>
              </IonButton> }
            <IonButton aria-label="Select floor plans"
                       disabled={maps.length == 0}
                       onClick={() => setSelectionMode(!isSelectionMode)}>
              <IonIcon icon={checkmarkOutline}/>
            </IonButton>
            <IonButton aria-label="Create from floor plan"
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
        <IonCard>
          <IonCardContent>
            { importButton }
            { exportButton }
          </IonCardContent>
        </IonCard>
      </IonContent>
    </>
  );
};
