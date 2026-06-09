/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as Base from './model/base';
import * as Json from './json';
import { logger } from './logging';
import { UUID } from './uuid';


/**
 * An abstract store for persisting specific entity instances.
 *
 * This class provides abstract async CRUD operations for storing and
 * retrieving instances of a specific concrete subclasses of {@link
 * Entity}, as given by the store instance's `E` type parameter.
 *
 * Note that persisted entities are not automatically updated when
 * modified, their lifecycle including updates must be managed by the
 * application.
 *
 * @typeParam E - concrete type of entity this store can persist
 */
export interface Store<E extends Base.Entity> {

  /**
   * Determines if the store has been initialised.
   */
  isInitialised: boolean;

  /**
   * Initialises the store as an async operation.
   *
   * @throws {Error} if the store has already been initialised
   */
  initialise(factory: IDBFactory): Promise<void>;

  /**
   * Closes, flushes and releases any resources held by the store.
   *
   * @throws {Error} if the store has not been initialised
   */
  close(): Promise<void>;

  /**
   * Loads an entity with the given id.
   *
   * @returns entity instance with the given id
   * @param id - UUID identifier of the entity to retrieve
   * @throws {Error} if no such entity was found
   */
  load(id: UUID): Promise<E>;

  /**
   * Lists all known persisted entities.
   *
   * @returns an {Array} of all known persisted entities
   * @throws {Error} if no such entity was found
   */
  list(): Promise<E[]>;

  /**
   * Persists a new entity in the store.
   *
   * @param entity - instance to be persisted
   * @throws {Error} if an entity with the same identifier has already
   * been persisted.
   */
  create(entity: E): Promise<void>;

  /**
   * Updates an already known entity in the store.
   *
   * @param entity - instance to be updated
   * @throws {Error} if the instance with the given identifier has not
   * already been created in the store
   */
  update(entity: E): Promise<E>;

  /**
   * Removes an already known entity in the store.
   *
   * @param id - identifier of the instance to be updated
   * @throws {Error} if the instance with the given identifier has not
   * already been created in the store
   */
  remove(id: UUID): Promise<void>;

}


interface IDBEvent extends Event {

  target: IDBRequest;

}

/**
 * A {@link Store} implementation using the Web Platform IndexDB API.
 *
 * Compared to the standard IndexDB API, this implementation provides
 * a contemporary async based API, and returns entity instances, not
 * plain data objects.
 */
export class IndexDbStore<E extends Base.Entity> implements Store<E> {


  public get isInitialised() {
    return this.db != null;
  }

  readonly entityType: Base.Type<E>;
  readonly dbName: string;
  readonly entityStoreName: string;

  private db: IDBDatabase | null = null;

  private static IDB_VERSION = 1;

  constructor(entityType: Base.Type<E>, dbName?: string) {
    this.entityType = entityType;
    this.dbName = 'SensemapEditor' + (dbName || entityType.name);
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
            resolve(this.unmarshal(data));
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
            req.result.map(data => this.unmarshal(data))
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
        entity.__touch();
        req = txn.objectStore(
          this.entityStoreName
        ).add(
          this.marshal(entity)
        );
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
        entity.__touch();
        req = txn.objectStore(
          this.entityStoreName
        ).put(
          this.marshal(entity)
        );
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
    });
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

  private marshal(instance: E) {
    return Base.StorageAdaptor.adaptorForClass(
      this.entityType
    ).marshalInstance(
      instance
    );
  }

  private unmarshal(data: Json.Object): E {
    return Base.StorageAdaptor.adaptorForClass(
      this.entityType
    ).unmarshalData(
      data
    );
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
