/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';
import { IonButton } from '@ionic/react';

import './Welcome.css';

export const Welcome: React.FunctionComponent = () => {
  return (
    <div id="container">
      <h1>Sensemap Editor</h1>
      <p>Add a map to get started</p>
      <p>
        <IonButton routerLink="/device-map/add">Add a Device Map</IonButton>
      </p>
    </div>
  );
};
