/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';
import { IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from '@ionic/react';

import { Welcome } from '../components/Welcome';

import './Home.css';

const Home: React.FunctionComponent = () => {
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle color="primary">Sensemap</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <Welcome/>
      </IonContent>
    </IonPage>
  );
};

export default Home;
