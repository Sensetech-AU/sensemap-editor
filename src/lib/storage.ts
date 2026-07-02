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
   * Closes, flushes and releases any resources held by the store.
   *
   * @throws {StorageError} if the store has not been initialised
   */
  close(): Promise<void>;

  /**
   * Determines if this store contains a specific entity.
   *
   * @returns true if the store contains an entity with the given id,
   * else false
   * @param id - UUID identifier of the entity to check
   * @throws {StorageError} if a storage error occurs
   */
  has(id: UUID): Promise<boolean>;

  /**
   * Loads an entity with the given id.
   *
   * @returns entity instance with the given id
   * @param id - UUID identifier of the entity to retrieve
   * @throws {StorageError} if no such entity was found
   */
  load(id: UUID): Promise<E>;

  /**
   * Lists all known persisted entities.
   *
   * @returns an {Array} of all known persisted entities
   * @throws {StorageError} if no such entity was found
   */
  list(): Promise<E[]>;

  /**
   * Persists a new entity in the store.
   *
   * @param entity - instance to be persisted
   * @throws {StorageError} if an entity with the same identifier has
   * already been persisted.
   */
  create(entity: E): Promise<void>;

  /**
   * Updates an already known entity in the store.
   *
   * @param entity - instance to be updated
   * @throws {StorageError} if the instance with the given identifier
   * has not already been created in the store
   */
  update(entity: E): Promise<E>;

  /**
   * Removes an already known entity in the store.
   *
   * @param id - identifier of the instance to be updated
   * @throws {StorageError} if the instance with the given identifier
   * has not already been created in the store
   */
  remove(id: UUID): Promise<void>;

  /**
   * Supports importing marshalled entity data from an external source.
   *
   * @see {@link IndexDbStore.export}
   * @param marshalled - marshalled JSON entity data to be imported,
   * must be a JSON array containing JSON elements, one per entity to
   * import
   */
  import(marshalled: Json.Array): Promise<void>;

  /**
   * Supports exporting all marshalled entity data to an external source.
   *
   * @see {@link IndexDbStore.import}
   * @param marshalled - marshalled JSON entity data to be imported,
   * one array entry per entity
   */
  export(): Promise<Json.Array>;

}


/**
 * Thrown by storage classes when an error occurs.
 */
export class StorageError extends Error {}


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


  private static IDB_VERSION = 1;


  public get isInitialised() {
    return this.db != null;
  }

  public readonly entityType: Base.Type<E>;
  public readonly dbName: string;
  public readonly entityStoreName: string;

  private db: IDBDatabase | null = null;

  public constructor(entityType: Base.Type<E>,
                     dbName?: string) {
    this.entityType = entityType;
    this.dbName = 'SensemapEditor' + (dbName || entityType.name);

    const typeName = Base.StorageAdaptor.adaptorForClass(entityType).typeName;
    const nameParts = typeName.split('.');
    this.entityStoreName = nameParts[nameParts.length - 1];
  }

  /**
   * Initialises the store as an async operation.
   *
   * @param factory - an IDBFactory implementation to use to create
   * the underlying IndexDB database
   * @throws {StorageError} if the store has already been initialised
   */
  public async initialise(factory: IDBFactory): Promise<void> {
    const name = this.dbName;
    const version = IndexDbStore.IDB_VERSION;
    logger.info(`Initialising database "${name}", v${version}`);

    if (this.db !== null) {
      throw new StorageError('Already initialised');
    }

    return new Promise((resolve, reject) => {
      const opener = factory.open(name, version);
      opener.onsuccess = (event) => {
        this.db = (event as IDBEvent).target?.result as IDBDatabase;
        resolve();
      };
      opener.onerror = () => {
        reject(
          new StorageError(
            `Failed to open database: ${name}:${version}: ${opener.error}`
          )
        );
      };
      opener.onupgradeneeded = (event) => {
        this.buildSchema((event.target as IDBRequest)?.result as IDBDatabase);
      }
    });
  }

  public async has(id: UUID): Promise<boolean> {
    const name = this.entityStoreName;
    logger.debug(`Loading "${id} from ${this.dbName}:${name}"`);
    return new Promise((resolve, reject) => {
      const txn = this.roTransaction(name);
      let req = null;
      try {
        req = txn.objectStore(this.entityStoreName).getKey(id);
      } catch (e: any) {
        txn.abort();
        throw new StorageError(e.toString());
      }
      req.onsuccess = () => {
        try {
          const data = req.result;
          if (data !== undefined) {
            resolve(true);
          } else {
            resolve(false);
          }
        } catch (e) {
          reject(e);
        }
      };
      req.onerror = () => {
        if (!req.error) {
          resolve(true);
        } else if (req.error.name === 'DataError') {
          resolve(false);
        } else {
          reject(
            new StorageError(
              `Failed to load entity id "${id}" in "${name}": ${req.error}`
            )
          );
        }
      };
    });
  }

  public async load(id: UUID): Promise<E> {
    const name = this.entityStoreName;
    logger.debug(`Loading "${id} from ${this.dbName}:${name}"`);
    return new Promise((resolve, reject) => {
      const txn = this.roTransaction(name);
      let req = null;
      try {
        req = txn.objectStore(this.entityStoreName).get(id);
      } catch (e: any) {
        txn.abort();
        throw new StorageError(e.toString());
      }
      req.onsuccess = () => {
        try {
          const data = req.result;
          if (data !== undefined) {
            resolve(this.unmarshal(data));
          } else {
            reject(new StorageError(`No entity found with id: ${id}`));
          }
        } catch (e) {
          reject(e);
        }
      };
      req.onerror = () => {
        reject(
          new StorageError(
            `Failed to load entity id "${id}" in "${name}": ${req.error}`
          )
        );
      };
    });
  }

  public async list(): Promise<E[]> {
    const name = this.entityStoreName;
    logger.debug(`Listing "${this.dbName}:${name}"`);
    return new Promise((resolve, reject) => {
      const txn = this.roTransaction(name);
      let req = null;
      try {
        req = txn.objectStore(this.entityStoreName).getAll();
      } catch (e: any) {
        txn.abort();
        throw new StorageError(e.toString());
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
          new StorageError(
            `Failed to list entities in "${name}": ${req.error}`
          )
        );
      };
    });
  }

  public async create(entity: E): Promise<void> {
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
      } catch (e: any) {
        txn.abort();
        throw new StorageError(e.toString());
      }
      req.onsuccess = () => {
        resolve();
      };
      req.onerror = () => {
        reject(
          new StorageError(
            `Failed to create entity "${entity.id}" in "${name}": ${req.error}`
          )
        );
      };
    });
  }

  public async update(entity: E): Promise<E> {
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
      } catch (e: any) {
        txn.abort();
        throw new StorageError(e.toString());
      }

      req.onsuccess = () => {
        resolve(entity);
      };
      req.onerror = () => {
        reject(
          new StorageError(
            `Failed to update entity "${entity.id}" in "${name}": ${req.error}`
          )
        );
      };
    });
  }

  public async remove(id: UUID): Promise<void> {
    const name = this.entityStoreName;
    logger.debug(`Removing "${id}" in "${this.dbName}:${name}"`);
    return new Promise((resolve, reject) => {
      const txn = this.rwTransaction(name);
      let req = null;
      try {
        req = txn.objectStore(this.entityStoreName).delete(id);
      } catch (e: any) {
        txn.abort();
        throw new StorageError(e.toString());
      }
      req.onsuccess = () => {
          resolve();
      };
      req.onerror = () => {
        reject(
          new StorageError(
            `Failed to remove enttity id "${id}" in "${name}": ${req.error}`
          )
        );
      };
    });
  }

  public async close(): Promise<void> {
    const name = this.dbName;
    logger.debug(`Closing "${name}"`);

    const db = this.db;
    if (db === null) {
      throw new StorageError('Store not yet initialised');
    }

    return new Promise((resolve) => {
      db.close();
      this.db = null;
      resolve();
    });
  }

  public async import(marshalled: Json.Array): Promise<void> {
    logger.debug(`Importing to "${this.dbName}:${this.entityStoreName}"`);
    for (const data of marshalled) {
      if (typeof data !== 'object') {
        throw new StorageError('Imported array elements must be JSON objects');
      }
      // Un-marshal the data to ensure it is in the correct format
      const entity = this.unmarshal(data as Json.Object);
      let existing = await this.has(entity.id);
      if (!existing) {
        await this.create(entity);
      } else {
        await this.update(entity);
      }
    }
  }

  public async export(): Promise<Json.Array> {
    const name = this.entityStoreName;
    logger.debug(`Exporting from "${this.dbName}:${name}"`);

    return new Promise((resolve, reject) => {
      const txn = this.roTransaction(name);
      let req = null;
      try {
        req = txn.objectStore(this.entityStoreName).getAll();
      } catch (e: any) {
        txn.abort();
        throw new StorageError(e.toString());
      }
      req.onsuccess = () => {
        try {
          resolve(req.result);
        } catch (e) {
          reject(e);
        }
      };
      req.onerror = () => {
        reject(
          new StorageError(
            `Failed to export entities in "${name}": ${req.error}`
          )
        );
      };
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
      throw new StorageError('Store not yet initialised');
    }

    return this.db.transaction(storeName, 'readonly');
  }

  private rwTransaction(storeName: string): IDBTransaction {
    if (this.db === null) {
      throw new StorageError('Store not yet initialised');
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
