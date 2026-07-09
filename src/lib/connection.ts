/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as DeviceMap from './model/device-map';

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
  async enumerateDevices(
    configuration: DeviceMap.DeviceDimensions
  ): Promise<Device[]> {
    const port = await this.implementation.requestPort({
      // XXX Filter does not work with Chrome 149 or FF 152 on
      // Linux. May be Linux-specific? Needs testing on MacOS.
      // filters: [ Manager.miniPrototypeFilter ]
    });
    logger.info(
      `Found serial port with info: ${JSON.stringify(port.getInfo())}`
    );

    return [
      new Device(
        configuration,
        new SerialConnection(
          port,
          {
            baudRate: 115200,
            dataBits: 8,
            parity: "none",
            stopBits: 1,
            flowControl: "none"
          }
        )
      )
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


enum SerialMessageIds {
  Acknowledge = 0x01,
  NegativeAcknowledge = 0x02,
  Update = 0x10,
  Clear = 0x11,
};

enum QueueResult {
  CONTINUE,
  QUIT
};

/**
 * Implementation of "Interface Control Document (ICD)
 * 5x7 Braille Display UART Protocol" specification
 */
class SerialConnection extends BaseConnection {

  static readonly Sync = 0x5a;
  static readonly MessageIds = SerialMessageIds;

  public get isOpen(): boolean {
    return (
      this.port.connected &&
        this.port.readable != null &&
        this.port.writable != null
    );
  }

  readonly port: SerialPort;
  readonly options: SerialOptions;

  private readonly sendQueue = new AsyncQueue<() => Promise<QueueResult>>(128);

  constructor(port: SerialPort,
              options: SerialOptions) {
    super(ConnectionType.USB);
    this.port = port;
    this.options = options;
  }

  override async open(): Promise<void> {
    logger.debug(`${this}.open()`);
    if (this.isOpen) {
      throw new Error(`${this} is already connected to ${this.port}`);
    }
    await this.port.open(this.options);
    this.processSendQueue();
  }

  override async update(map: DeviceMap.Map): Promise<void> {
    logger.debug(`${this}.update(${map})`);
    if (!this.isOpen) {
      throw new Error(`${this} is not connected`);
    }

    await this.queuePacket(
      SerialConnection.MessageIds.Update,
      toPayload(map)
    );
  }

  override async clear(): Promise<void> {
    logger.debug(`${this}.clear()`);
    if (!this.isOpen) {
      throw new Error(`${this} is not connected`);
    }

    await this.queuePacket(
      SerialConnection.MessageIds.Clear,
      new Uint8Array(0)
    );
  }

  override async close(): Promise<void> {
    logger.debug(`${this}.close()`);
    if (!this.isOpen) {
      throw new Error(`${this} is not connected`);
    }
    this.sendQueue.enqueue(
      async () => { await this.port.close(); return QueueResult.QUIT }
    );
  }

  private async queuePacket(
    command: SerialMessageIds,
    payload: Uint8Array
  ): Promise<void> {
    const packet = new Uint8Array(4 + payload.length);
    const checksum = new CheckSum();
    packet[0] = SerialConnection.Sync;
    packet[1] = checksum.acc(command);
    packet[2] = checksum.acc(payload.length);
    for (let i = 0; i < payload.length; i++) {
      packet[3 + i] = checksum.acc(payload[i]);
    }
    packet[3 + payload.length] = checksum.value;

    this.sendQueue.enqueue(
      async () => { await this.sendPacket(packet); return QueueResult.CONTINUE; }
    );
  }

  private async processSendQueue() {
    logger.debug('Send queue is running');
    let lastError: Error | null = null;
    while (true) {
      logger.trace('Send queue processing a job');
      const job = await this.sendQueue.dequeue();
      let result = QueueResult.CONTINUE;
      try {
        result = await job();
      } catch(e) {
        logger.error(`${this} error processing job: ${e}`);
        lastError = e as Error;
      }
      if (result === QueueResult.QUIT) {
        break;
      }
    }
    logger.debug('Send queue is exiting');
    if (lastError !== null) {
      throw lastError;
    }
  }

  private async sendPacket(packet: Uint8Array): Promise<void> {
    logger.trace(`Sending packet: ${[...packet].map(b => b.toString(16))}`);
    let writer: WritableStreamDefaultWriter<Uint8Array> | undefined = undefined;
    try {
      writer = this.port.writable?.getWriter();
      if (writer === undefined) {
        throw new Error(`${this} is not writable`);
      }
      await writer.write(packet);
    } finally {
      if (writer !== undefined) {
        writer.releaseLock();
      }
    }

    const response = await this.receivePacket();
    if (response[1] === SerialMessageIds.NegativeAcknowledge) {
      throw new Error(`Command not acknowledged: ${packet[1]}`);
    }
    if (response[1] !== SerialMessageIds.Acknowledge) {
      throw new Error(`Unexpected command response: ${response[1].toString(16)}`);
    }
  }

  private async receivePacket(): Promise<Uint8Array> {
    let reader: ReadableStreamDefaultReader<Uint8Array> | undefined = undefined;
    let sync: number | null = null;
    let command: number | null = null;
    let length: number | null = null;
    let packet = new Uint8Array(0);

    try {
      reader = this.port.readable?.getReader();
      if (reader === undefined) {
        throw new Error(`${this} is not readable`);
      }

      let targetLength = 3;
      while (packet.length < targetLength) {
        const result = await reader.read();
        if (result.done) {
          throw new Error(`${this} reader was cancelled before reading command response`);
        }

        packet = Uint8Array.from([...packet, ...result.value]);
        if (sync === null && packet.length > 1) {
          sync = packet[0];
          if (sync !== SerialConnection.Sync) {
            throw new Error(
              `${this} first byte received not SYNC (${SerialConnection.Sync}): ${sync}`
            );
          }
        }
        if (command === null && packet.length > 2) {
          command = packet[1];
        }
        if (length === null && packet.length > 3) {
          length = packet[2];
          targetLength = 4 + length;
        }
      }
    } finally {
      if (reader !== undefined) {
        reader.releaseLock();
      }
    }

    logger.trace(`Received packet: ${[...packet].map(b => b.toString(16))}`);

    const checksum = new CheckSum();
    // don't include the received SYNC or CHKSUM in the checksum
    for (let i = 1; i < packet.length - 1; i++) {
      checksum.acc(packet[i]);
    }

    const packetChecksum = packet[packet.length - 1]
    if (checksum.value !== packetChecksum) {
      throw new Error(
        `${this} expected checksum: ${checksum.value.toString(16)} received: ${packetChecksum.toString(16)}`
      );
    }

    return packet;
  }

}


class CheckSum {

  get value() {
    return this._value;
  }
  private _value = 0;

  acc(update: number): number {
    this._value = this._value ^ update;
    return update;

  }

}


function toUnsigned(n: number) {
  if (n < 0) {
    throw new Error('Cannot represent negative numbers as unsigned');
  }
  return n >>> 0;
}


function toPayload(map: DeviceMap.Map): Uint8Array {
  const payload = new Uint8Array(
    Math.ceil((map.pinColumns * map.pinRows) / 8)
  );
  let payloadRows = 0;
  let accumulator = toUnsigned(0);
  let accumulatorBits = 0;
  for (const pin of map.pins) {
    accumulator |= toUnsigned(pin ? 1 : 0) << accumulatorBits;
    accumulatorBits++;

    if (accumulatorBits == 8) {
      payload[payloadRows] = accumulator;
      accumulator = toUnsigned(0);
      accumulatorBits = 0;
      payloadRows++;
    }
  }
  if (accumulatorBits > 0) {
    payload[payloadRows] = accumulator;
  }
  return payload;
}


// The following async classes are a cleaned up version of this SO
// answer:
// https://stackoverflow.com/questions/50382553/asynchronous-bounded-queue-in-js-ts-using-async-await
// Would be good to find a more bullet-proof NPM dependency but none
// that I can support blocking dequeue, which is critical for the
// current implementation.

class AsyncSemaphore {

  private promises = Array<(value: any) => void>();

  constructor(private permits: number) {}

  signal() {
    this.permits += 1;
    if (this.promises.length > 0) {
      this.promises.pop()!(this);
    }
  }

  async wait() {
    if (this.permits == 0 || this.promises.length > 0) {
      await new Promise((r) => this.promises.unshift(r))
    }
    this.permits -= 1;
  }

}

class AsyncQueue<T> {

  private queue = Array<T>();
  private waitingEnqueue: AsyncSemaphore;
  private waitingDequeue: AsyncSemaphore;

  constructor(readonly maxSize: number) {
    this.waitingEnqueue = new AsyncSemaphore(0);
    this.waitingDequeue = new AsyncSemaphore(maxSize);
  }

  async enqueue(x: T): Promise<void> {
    await this.waitingDequeue.wait();
    this.queue.unshift(x);
    this.waitingEnqueue.signal();
  }

  async dequeue(): Promise<T> {
    this.waitingDequeue.signal();
    await this.waitingEnqueue.wait();
    return this.queue.pop()!;
  }

}


export const _test = {
  CheckSum,
  toUnsigned,
  toPayload
};
