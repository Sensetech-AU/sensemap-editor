/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as DeviceMap from './model/devicemap';

import { logger } from './logging';


/**
 * Enumerates known Sensemap devices.
 */
export class Manager {

  private static readonly miniPrototypeFilter: SerialPortFilter = {
    usbVendorId: 0x2341
  }

  private readonly implementation: Serial;

  constructor(implementation: Serial) {
    this.implementation = implementation;
  }

  /**
   * Returns a list of known Sensemap devices.
   *
   * @returns a list of known Sensemap devices, either devices seen
   * previously and cached, or those currently connected
   */
  async enumerateDevices(): Promise<Device[]> {
    const port = await this.implementation.requestPort({
      // XXX Filter does not work with Chrome 149 or FF 152 on
      // Linux. May be Linux-specific? Needs testing on MacOS.
      // filters: [ Manager.miniPrototypeFilter ]
    });
    logger.info(
      `Found serial port with info: ${JSON.stringify(port.getInfo())}`
    );

    return [
    ];
  }

}

/**
 * A known Sensemap device.
 */
export class Device {

  /**
   * Supported pin configuration for this device.
   */
  public readonly configuration: DeviceMap.DeviceDimensions;

  /**
   * Connection to this device.
   */
  public get connection(): Connection {
    return this.connectionImplementation;
  }
  private readonly connectionImplementation: BaseConnection;


  constructor(configuration: DeviceMap.DeviceDimensions,
              connectionImplementation: BaseConnection) {
    this.configuration = configuration;
    this.connectionImplementation = connectionImplementation;
  }

  /**
   * Clears the device, resetting all pins to down.
   */
  public async clear(): Promise<void> {
    if (!this.connection.isOpen) {
      throw new Error('Connection to device is closed');
    }

    await this.connectionImplementation.clear();
  }

  /**
   * Updates the map displayed on a device.
   */
  public async updateMap(map: DeviceMap.Map): Promise<void> {
    if (!this.configuration.matches(map)) {
      throw new Error(`${map} does not match device configuration: ${this.configuration}`)
    }
    if (!this.connection.isOpen) {
      throw new Error('Connection to device is closed');
    }

    await this.connectionImplementation.update(map);
  }

  public toString(): string {
    return `${this.constructor.name}(configuration: ${this.configuration}, connection: ${this.connection})`;
  }

}


/**
 * A connection to a device.
 */
export interface Connection {

  /**
   * This connection's type.
   */
  readonly type: ConnectionType;

  /**
   * Determines if this connection is currently active.
   */
  readonly isOpen: boolean;

  /**
   * Opens this connection so it can be used.
   */
  open(): Promise<void>;

  /**
   * Closes this connection, releasing its resources.
   */
  close(): Promise<void>;

}


enum ConnectionType {
  USB,
  Bluetooth
}


/**
 * Module-private base class for connection implementations.
 */
abstract class BaseConnection implements Connection {


  /**
   * All supported connection types.
   */
  public static readonly Type = ConnectionType;

  /**
   * This connection's type.
   */
  public readonly type: ConnectionType;

  /**
   * Determines if this connection is currently active.
   */
  public abstract readonly isOpen: boolean;


  constructor(type: ConnectionType) {
    this.type = type;
  }

  /**
   * Opens this connection so it can be used.
   */
  abstract open(): Promise<void>;

  /**
   * Closes this connection, releasing its resources.
   */
  abstract close(): Promise<void>;

  /**
   * Sends an update command to the device.
   */
  abstract update(map: DeviceMap.Map): Promise<void>;

  /**
   * Sends a clear command to the device.
   */
  abstract clear(): Promise<void>;

  public toString(): string {
    return `${this.constructor.name}(type: ${ConnectionType[this.type]}, isOpen: ${this.isOpen})`;
  }

}

