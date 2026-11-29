import Dexie, { type Table } from 'dexie';
import type {
  AppSettings,
  Customer,
  DictionaryEntry,
  LedgerEntry,
  PriceItem,
} from '../types/ledger';

export class BolKhataDB extends Dexie {
  customers!: Table<Customer, string>;
  entries!: Table<LedgerEntry, string>;
  priceItems!: Table<PriceItem, string>;
  dictionary!: Table<DictionaryEntry, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('bolkhata_db');
    this.version(1).stores({
      customers: 'id, name, phone, updatedAt',
      entries: 'id, customerId, type, createdAt',
      priceItems: 'id, name',
      dictionary: 'id, spoken, corrected',
      settings: 'id',
    });
  }
}

export const db = new BolKhataDB();
