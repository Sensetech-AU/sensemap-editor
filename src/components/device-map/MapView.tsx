/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';
import * as Router from 'react-router';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import { arrowBackOutline } from 'ionicons/icons';
import {
  TransformWrapper,
  TransformComponent,
} from "react-zoom-pan-pinch";

import * as Context from '../../context';
import * as Model from '../../lib/model/base';
import * as DeviceMap from '../../lib/model/device-map';
import * as Solid from '../../lib/io/solid';
import { UUID } from '../../lib/uuid';
import { logger } from '../../lib/logging';

import { Simulator } from './Simulator';

import './MapView.css'


interface Props {
  onUpdate: (map: DeviceMap.Map) => void;
  onBack: () => void;
}


interface Params {
  id: UUID;
}


export const MapView: React.FunctionComponent<Props> = ({
  onUpdate,
  onBack
}: Props) => {
  const app = React.useContext(Context.AppContext);
  const { id } = Router.useParams<Params>();
  const [map, setMap] = React.useState<DeviceMap.Map | null>(null);
  const [isExporting, setIsExporting] = React.useState<boolean>(false);
  const exportWorker = React.useRef<Worker | null>(null);

  React.useEffect(() => {
    let ignore = false;
    async function init() {
      const map = await app.deviceMaps.load(id);
      if (!ignore) {
        setMap(map);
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
      map.drawLabel();
      onUpdate(map);
    }
  }

  async function exportMap() {
    if (map != null) {
      setIsExporting(true);
      const worker = new Worker(
        new URL('../../lib/io/solid.ts', import.meta.url),
        { type: 'module' },
      );
      worker.onmessage = (e: MessageEvent<Solid.WorkerResult>) => {
        const result = e.data;
        if (result.model != null) {
          const url = URL.createObjectURL(result.model);
          const link = document.createElement('A') as HTMLAnchorElement;
          link.style.display = 'none';
          link.href = url;
          link.download = `${map.name}.stl`;
          document.body.appendChild(link);
          link.click();
          setTimeout(() => {
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            setIsExporting(false);
            exportWorker.current = null;
          }, 200);
        } else {
          setIsExporting(false);
          exportWorker.current = null;
          logger.error(
            `Worker failed to render STL file for export: ${result.message}`
          );
        }

      };

      const serialisedMap = Model.ClassStorageAdaptor.adaptorForClass(
        DeviceMap.Map
      ).marshalInstance(map)
      worker.postMessage(serialisedMap);
      exportWorker.current = worker;
    }
  }

  const exportButton = !isExporting
    ? <IonButton disabled={map == null} onClick={exportMap}>Export</IonButton>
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
          <IonTitle>
            <IonInput value={map?.name || ""}
                      placeholder="Map name"
                      onIonInput={e => setName(e.detail.value || null)}/>
          </IonTitle>
          <IonButtons slot="end">
            { exportButton }
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent color="light" className="ion-padding">
      <div className='simulator-wrapper'>
        <TransformWrapper panning={{ excluded: ['simulator-pin'] }}
                          centerOnInit={true}
                          centerZoomedOut={true}
                          minScale={1}
                          maxScale={3}>
            <TransformComponent>
              { map && <Simulator map={map} onUpdate={onUpdate}/> }
            </TransformComponent>
          </TransformWrapper>
        </div>
      </IonContent>
    </>
  );
};
