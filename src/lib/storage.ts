/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import { Entity } from './model';
import { logger } from './logging';
import { UUID } from './util';


export interface Store<E extends Entity> {

  isInitialised: boolean;

  initialise(factory: IDBFactory): Promise<void>;

  load(id: UUID): Promise<E>;

  list(): Promise<E[]>;

  create(entity: E): Promise<void>;

  update(entity: E): Promise<E>;

  remove(id: UUID): Promise<void>;

  close(): Promise<void>;

}


interface IDBEvent extends Event {

  target: IDBRequest;

}

export class IndexDbStore<E extends Entity> implements Store<E> {


  public get isInitialised() {
    return this.db != null;
  }

  readonly entityType: new (...args: any[]) => E;
  readonly dbName: string;
  readonly entityStoreName: string;

  private db: IDBDatabase | null = null;

  private static IDB_VERSION = 1;

  constructor(entityType: new (...args: any[]) => E) {
    this.entityType = entityType;
    this.dbName = 'SensemapEditor' + entityType.name;
    this.entityStoreName = entityType.name;
  }

  async initialise(factory: IDBFactory): Promise<void> {
    const name = this.dbName;
    const version = IndexDbStore.IDB_VERSION;
    logger.info(`Initialising database "${name}", v${version}`);

    if (this.db !== null) {
      throw new Error('Already initialised');
    }

    return new Promise((resolve, reject) => {
      const opener = factory.open(name, version);
      opener.onsuccess = (event) => {
        this.db = (event as IDBEvent).target?.result as IDBDatabase;
        resolve();
      };
      opener.onerror = () => {
        reject(
          new Error(
            `Failed to open database: ${name}:${version}: ${opener.error}`
          )
        );
      };
      opener.onupgradeneeded = (event) => {
        this.buildSchema((event.target as IDBRequest)?.result as IDBDatabase);
      }
    });
  }

  load(id: UUID): Promise<E> {
    const name = this.entityStoreName;
    logger.debug(`Loading "${id} from ${this.dbName}:${name}"`);
    return new Promise((resolve, reject) => {
      const txn = this.roTransaction(name);
      let req = null;
      try {
        req = txn.objectStore(this.entityStoreName).get(id);
      } catch (e) {
        txn.abort();
        throw e;
      }
      req.onsuccess = () => {
        try {
          const data = req.result;
          if (data !== undefined) {
            resolve(this.newInstance(data));
          } else {
            reject(new Error(`No entity found with id: ${id}`));
          }
        } catch (e) {
          reject(e);
        }
      };
      req.onerror = () => {
        reject(
          new Error(
            `Failed to load entity id "${id}" in "${name}": ${req.error}`
          )
        );
      };

    });
  }

  async list(): Promise<E[]> {
    const name = this.entityStoreName;
    logger.debug(`Listing "${this.dbName}:${name}"`);
    return new Promise((resolve, reject) => {
      const txn = this.roTransaction(name);
      let req = null;
      try {
        req = txn.objectStore(this.entityStoreName).getAll();
      } catch (e) {
        txn.abort();
        throw e;
      }
      req.onsuccess = () => {
        try {
          resolve(
            req.result.map(data => this.newInstance(data))
          );
        } catch (e) {
          reject(e);
        }
      };
      req.onerror = () => {
        reject(
          new Error(
            `Failed to list entities in "${name}": ${req.error}`
          )
        );
      };
    });
  }

  async create(entity: E): Promise<void> {
    const name = this.entityStoreName;
    logger.debug(`Creating "${entity.id}" in "${this.dbName}:${name}"`);

    return new Promise((resolve, reject) => {
      const txn = this.rwTransaction(name);
      let req = null;
      try {
        req = txn.objectStore(this.entityStoreName).add(entity);
      } catch (e) {
        txn.abort();
        throw e;
      }
      req.onsuccess = () => {
        resolve();
      };
      req.onerror = () => {
        reject(
          new Error(
            `Failed to create entity "${entity.id}" in "${name}": ${req.error}`
          )
        );
      };
    });
  }

  async update(entity: E): Promise<E> {
    const name = this.entityStoreName;
    logger.debug(`Updating "${entity.id}" in "${this.dbName}:${name}"`);
    return new Promise((resolve, reject) => {
      const txn = this.rwTransaction(name);
      let req = null;
      try {
        req = txn.objectStore(this.entityStoreName).put(entity);
      } catch (e) {
        txn.abort();
        throw e;
      }

      req.onsuccess = () => {
        resolve(entity);
      };
      req.onerror = () => {
        reject(
          new Error(
            `Failed to update entity "${entity.id}" in "${name}": ${req.error}`
          )
          );
        };

      }
    );
  }

  async remove(id: UUID): Promise<void> {
    const name = this.entityStoreName;
    logger.debug(`Removing "${id}" in "${this.dbName}:${name}"`);
    return new Promise((resolve, reject) => {
      const txn = this.rwTransaction(name);
      let req = null;
      try {
        req = txn.objectStore(this.entityStoreName).delete(id);
      } catch (e) {
        txn.abort();
        throw e;
      }
      req.onsuccess = () => {
          resolve();
      };
      req.onerror = () => {
        reject(
          new Error(
            `Failed to remove enttity id "${id}" in "${name}": ${req.error}`
          )
        );
      };
    });
  }

  async close(): Promise<void> {
    const name = this.dbName;
    logger.debug(`Closing "${name}"`);

    const db = this.db;
    if (db === null) {
      throw new Error('Store not yet initialised');
    }

    return new Promise((resolve, reject) => {
      db.close();
      this.db = null;
      resolve();
    });
  }

  private newInstance(data: any): E {
    const instance: E = Object.create(this.entityType.prototype);
    Object.assign(instance, data);
    return instance;
  }

  private roTransaction(storeName: string): IDBTransaction {
    if (this.db === null) {
      throw new Error('Store not yet initialised');
    }

    return this.db.transaction(storeName, 'readonly');
  }

  private rwTransaction(storeName: string): IDBTransaction {
    if (this.db === null) {
      throw new Error('Store not yet initialised');
    }

    return this.db.transaction(storeName, 'readwrite');
  }

  private buildSchema(db: IDBDatabase): void {
    logger.info(`Building schema for db "${this.dbName}"`);

    logger.debug(` - creating object store: "${this.entityStoreName}"`);
    db.createObjectStore(
      this.entityStoreName,
      { keyPath: 'id' }
    );
  }

}
