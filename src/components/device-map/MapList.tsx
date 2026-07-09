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
  IonInput,
  IonItem,
  IonLabel,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import {
  addOutline,
  arrowBackOutline,
  checkmarkOutline,
  searchOutline,
  trashOutline
} from 'ionicons/icons';
import { Temporal } from 'temporal-polyfill-lite';

import * as Context from '../../context';
import * as DeviceConfig from '../device-config/device-config';
import * as DeviceMap from '../../lib/model/device-map';
import { logger } from '../../lib/logging';


const TITLE_TEXT = 'DeviceMaps';


type Props = {
  maps: DeviceMap.Map[];
  onOpen: (map: DeviceMap.Map) => void;
  onNew: () => void;
  onDelete: (selected: DeviceMap.Map[]) => void;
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
  const [displayedMaps, setDisplayedMaps] = React.useState<DeviceMap.Map[]>([]);
  const searchInput = React.useRef<HTMLIonInputElement>(null);
  const [searchText, setSearchText] = React.useState('');
  const [isSelectionMode, setSelectionMode] = React.useState<boolean>(false);
  const [selectedMaps, setSelectedMaps] = React.useState<DeviceMap.Map[]>([]);
  const [
    deviceConfigs,
    setDeviceConfigs
  ] = React.useState<Map<string,DeviceConfig.Config>>(new Map());
  const [isImporting, setIsImporting] = React.useState<boolean>(false);
  const [isExporting, setIsExporting] = React.useState<boolean>(false);

  React.useEffect(() => {
    setDisplayedMaps(
      searchText.length > 0
        ? maps.filter(
          m => (m.name || '').toLocaleLowerCase().indexOf(searchText) >= 0
        )
        : maps
    );
  }, [maps, searchText]);


  React.useEffect(() => {
    if (searchInput.current) {
      searchInput.current.value = TITLE_TEXT;
    }
  }, [searchInput.current]);


  React.useEffect(() => {
    let ignore = false;
    async function init() {
      const configs = await app.listDeviceConfigs();
      if (!ignore) {
        setDeviceConfigs(
          new Map(
            configs.map(
              config => {
                const dimensions = config.dimensions;
                return [
                  `${dimensions.pinColumns}x${dimensions.pinRows}`,
                  config
                ]
              }
            )
          )
        );
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, []);

  function toggleSearch() {
    const input = searchInput.current;
    if (input) {
      input.setFocus();
    }
  }

  async function searchStart() {
    const input = searchInput.current;
    if (input) {
      const text = input.value || '';
      if (text.toString().trim() === TITLE_TEXT) {
        input.value = '';
      }
      (await input.getInputElement()).select();
    }
  }

  function updateSearch(text: string) {
    text = text.trim();
    if (text !== '' && text !== TITLE_TEXT) {
      setSearchText(text.toLocaleLowerCase());
    } else {
      setSearchText('');
    }
  }

  function searchEnd() {
    const input = searchInput.current;
    if (input) {
      const text = input.value || '';
      if (text.toString().trim() === '') {
        input.value = TITLE_TEXT;
        setSearchText('');
      }
    }
  }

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

  function getDeviceConfig(map: DeviceMap.Map) {
    return deviceConfigs.get(`${map.pinColumns}x${map.pinRows}`);
  }

  let cards = displayedMaps.map(
    map => {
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
            <p>{ getDeviceConfig(map)?.name }</p>
          </IonLabel>
        </IonItem>
      );
    }
  );

  if (maps.length == 0) {
    cards = [
      <IonItem key={''}
               button
               detail={true}
               lines="none"
               onClick={() => onNew() }>
        <IonLabel>Create a map to get started</IonLabel>
      </IonItem>
    ];
  } else if (displayedMaps.length == 0) {
    cards = [
      <IonItem key={''}
               button
               detail={false}
               lines="none">
        <IonLabel>No matching maps found</IonLabel>
      </IonItem>
    ];
  }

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
          await app.deviceMaps.import(marshalled);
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
    const jsonText = JSON.stringify(await app.deviceMaps.export());
    const jsonData = new TextEncoder().encode(jsonText.toWellFormed());
    const jsonBlob = new Blob([jsonData]);
    const jsonUrl = URL.createObjectURL(jsonBlob);
    const link = document.createElement('A') as HTMLAnchorElement;
    link.style.display = 'none';
    link.href = jsonUrl;
    link.download = `Device Maps ${timestamp.toString()}.json`;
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
          <IonTitle color="primary">
            <IonInput ref={searchInput}
                      placeholder="Search for maps"
                      onIonInput={e => updateSearch(e.detail.value || '')}
                      onIonFocus={searchStart}
                      onIonBlur={searchEnd}/>
          </IonTitle>
          <IonButtons slot="end">
            <IonButton aria-label="Search maps"
                       disabled={maps.length == 0}
                       onClick={() => toggleSearch()}>
              <IonIcon icon={searchOutline}/>
            </IonButton>
            { isSelectionMode &&
            <IonButton aria-label="Deleted selected maps"
                       disabled={selectedMaps.length == 0}
                       onClick={deleteSelected}>
              <IonIcon icon={trashOutline}/>
              </IonButton> }
            <IonButton aria-label="Select maps"
                       disabled={displayedMaps.length == 0}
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
