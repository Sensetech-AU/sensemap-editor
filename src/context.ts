/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';

import * as Connection from './lib/connection';
import * as DeviceMap from './lib/model/device-map';
import * as SenseMap from './lib/model/sense-map';
import * as Storage from './lib/storage';

/**
 * Provides access to commonly-used application services.
 *
 * Use the AppContext React Context variable to access an
 * already-initialised instance of this class.
 */
export class AppContextType {

  public get isInitialised(): boolean {
    return this._isInitialised;
  }
  private _isInitialised = false;

  public get senseMaps(): Storage.Store<SenseMap.Map> {
    return this._senseMaps;
  }
  private readonly _senseMaps: Storage.IndexDbStore<SenseMap.Map>;

  public get deviceMaps(): Storage.Store<DeviceMap.Map> {
    return this._deviceMaps;
  }
  private readonly _deviceMaps: Storage.IndexDbStore<DeviceMap.Map>;

  public readonly connectionManager: Connection.Manager | null;


  constructor() {
    this._senseMaps = new Storage.IndexDbStore(
      SenseMap.Map,
      'SenseMap'
    );
    this._deviceMaps = new Storage.IndexDbStore(
      DeviceMap.Map,
      'DeviceMap'
    );
    this.connectionManager = navigator.serial !== undefined
      ? new Connection.Manager(globalThis.navigator.serial)
      : null
  }

  async _initialise(): Promise<void> {
    await Promise.all([
      this._senseMaps.initialise(globalThis.indexedDB),
      this._deviceMaps.initialise(globalThis.indexedDB),
    ])
    this._isInitialised = true;
  }

}

const context = new AppContextType();

export const AppContext = React.createContext<AppContextType>(context);

export const DeviceContext = React.createContext<Connection.Device | null>(
  null
);
