/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import React from 'react';

import * as Connection from './lib/connection';
import * as DeviceConfig from './components/device-config/device-config';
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

  public get deviceConfigs(): Storage.Store<DeviceConfig.Config> {
    return this._deviceConfigs;
  }
  private readonly _deviceConfigs: Storage.IndexDbStore<DeviceConfig.Config>;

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
    this._deviceConfigs = new Storage.IndexDbStore(
      DeviceConfig.Config,
      'DeviceConfig'
    );
    this.connectionManager = navigator.serial !== undefined
      ? new Connection.Manager(globalThis.navigator.serial)
      : null
  }

  async _initialise(): Promise<void> {
    await Promise.all([
      this._senseMaps.initialise(globalThis.indexedDB),
      this._deviceMaps.initialise(globalThis.indexedDB),
      this.initialiseConfigs()
    ])
    this._isInitialised = true;
  }

  public async getDefaultConfig() {
    const configs = await this._deviceConfigs.list();
    if (configs.length == 0) {
      throw new Error('No device configs found');
    }
    let defaults = configs.filter(c => c.isDefault);
    return defaults.length > 0 ? defaults[0] : configs[0];
  }

  public async listDeviceConfigs() {
    const configs = await this._deviceConfigs.list();
    return configs.toSorted(DeviceConfig.Config.Comparator)
  }

  private async initialiseConfigs(): Promise<void> {
    await this._deviceConfigs.initialise(globalThis.indexedDB);
    const existing = await this._deviceConfigs.list();
    if (existing.length == 0) {
      const defaultConfig = new DeviceConfig.Config(
        `Full-sized prototype`,
        new DeviceMap.DeviceDimensions(24, 38)
      );
      defaultConfig.isDefault = true;
      await this._deviceConfigs.create(defaultConfig);
      await this._deviceConfigs.create(
        new DeviceConfig.Config(
          `Mini prototype`,
          new DeviceMap.DeviceDimensions(5, 7)
        )
      )
    }
  }

}

const context = new AppContextType();

export const AppContext = React.createContext<AppContextType>(context);

export const DeviceContext = React.createContext<Connection.Device | null>(
  null
);
