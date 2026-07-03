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

import { Config } from './device-config';


type Props = {
  configs: Config[];
  onNew: () => void;
  onUpdate: (config: Config) => void;
  onDelete: (selected: Config[]) => void;
  onBack: () => void;
}


export const ConfigList: React.FunctionComponent<Props> = ({
  configs,
  onNew,
  onUpdate,
  onDelete,
  onBack
}: Props) => {
  const app = React.useContext(Context.AppContext);
  const [isSelectionMode, setSelectionMode] = React.useState<boolean>(false);
  const [selectedConfigs, setSelectedConfigs] = React.useState<Config[]>([]);

  function toggleSelection(config: Config) {
    if (isSelectionMode) {
      const updatedSelection = selectedConfigs.includes(config)
        ? selectedConfigs.filter(m => m != config)
        : selectedConfigs.concat([config]);
      setSelectedConfigs(updatedSelection);
      if (updatedSelection.length == 0) {
        setSelectionMode(false);
      }
    }
  }

  function deleteSelected() {
    setSelectionMode(false);
    setSelectedConfigs([]);
    onDelete(selectedConfigs);
  }

  async function setAsDefault(config: Config) {
    for (const other of await app.deviceConfigs.list()) {
      if (other.isDefault) {
        other.isDefault = false;
        onUpdate(other);
      }
    }
    config.isDefault = true;
    onUpdate(config);
  }

  const cards = configs.length == 0
    ? (
      <IonItem button
               detail={true}
               lines="none"
               onClick={() => onNew() }>
        <IonLabel>Create a config to get started</IonLabel>
      </IonItem>
    ) : configs.map(
      config => {
        const isSelected = selectedConfigs.includes(config);

        let subheading =
          `${config.dimensions.pinColumns} × ${config.dimensions.pinRows} pins`;
        if (config.isDefault) {
          subheading += ', default';
        }
        const selectedStart = (
          <IonCheckbox aria-label="Select this config"
                       slot="start"
                       checked={isSelected}/>
        );
        const selectedEnd = (
          !config.isDefault
            ? <IonButton slot="end"
                         onClick={() => setAsDefault(config)}>
                Set as Default
              </IonButton>
            : null
        );
        return (
          <IonItem key={config.id}
                   lines="none"
                   onClick={() => toggleSelection(config) }>
            { isSelectionMode && selectedStart }
            <IonLabel>
              <p>
                <b>{ config.name }</b>
              </p>
              <p>{ subheading }</p>
            </IonLabel>
            { isSelectionMode && selectedEnd }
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
          <IonTitle color="primary">Device Configs</IonTitle>
          <IonButtons slot="end">
            { isSelectionMode &&
            <IonButton aria-label="Deleted selected configs"
                       disabled={selectedConfigs.length == 0}
                       onClick={deleteSelected}>
              <IonIcon icon={trashOutline}/>
              </IonButton> }
            <IonButton aria-label="Select configs"
                       disabled={configs.length == 0}
                       onClick={() => setSelectionMode(!isSelectionMode)}>
              <IonIcon icon={checkmarkOutline}/>
            </IonButton>
            <IonButton aria-label="Create new config"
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
