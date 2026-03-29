/**
 * Shared test helpers — DRY utilities for all test files.
 */

import { resolve } from 'node:path';
import type { ParsedStatement, RuleContext, MigrationFile } from '../src/types/index.js';
import { StatementType, AlterTableAction, Severity } from '../src/types/index.js';
import { DEFAULT_CONFIG } from '../src/types/index.js';

export const FIXTURES_DIR = resolve(import.meta.dirname, 'fixtures');
export const FIXTURES_PRISMA_DIR = resolve(FIXTURES_DIR, 'prisma');

/** Build a minimal ParsedStatement for rule testing */
export function makeStatement(overrides: Partial<ParsedStatement>): ParsedStatement {
  return {
    type: StatementType.RAW,
    sql: '',
    tableName: '',
    rawNode: {},
    ...overrides,
  };
}

/** Build a minimal MigrationFile for rule testing */
export function makeMigration(overrides: Partial<MigrationFile> = {}): MigrationFile {
  return {
    name: '20240101000000_test',
    dirPath: '/tmp/test',
    filePath: '/tmp/test/migration.sql',
    sql: '',
    timestamp: '20240101000000',
    statements: [],
    ...overrides,
  };
}

/** Build a minimal RuleContext for rule testing */
export function makeContext(overrides: Partial<RuleContext> = {}): RuleContext {
  const migration = overrides.migration ?? makeMigration();
  return {
    migration,
    config: overrides.config ?? DEFAULT_CONFIG,
    allStatements: overrides.allStatements ?? migration.statements,
  };
}

/** Shorthand statement builders for common patterns */
export const statements = {
  dropColumn(table: string, column: string): ParsedStatement {
    return makeStatement({
      type: StatementType.ALTER_TABLE,
      action: AlterTableAction.DROP_COLUMN,
      sql: `ALTER TABLE "${table}" DROP COLUMN "${column}"`,
      tableName: table,
      columnName: column,
    });
  },

  dropTable(table: string): ParsedStatement {
    return makeStatement({
      type: StatementType.DROP_TABLE,
      sql: `DROP TABLE "${table}"`,
      tableName: table,
    });
  },

  addColumnNotNullNoDefault(table: string, column: string, dataType = 'int4'): ParsedStatement {
    return makeStatement({
      type: StatementType.ALTER_TABLE,
      action: AlterTableAction.ADD_COLUMN,
      sql: `ALTER TABLE "${table}" ADD COLUMN "${column}" INTEGER NOT NULL`,
      tableName: table,
      columnName: column,
      dataType,
      isNotNull: true,
      hasDefault: false,
    });
  },

  addColumnNotNullWithDefault(table: string, column: string, dataType = 'text'): ParsedStatement {
    return makeStatement({
      type: StatementType.ALTER_TABLE,
      action: AlterTableAction.ADD_COLUMN,
      sql: `ALTER TABLE "${table}" ADD COLUMN "${column}" TEXT NOT NULL DEFAULT 'value'`,
      tableName: table,
      columnName: column,
      dataType,
      isNotNull: true,
      hasDefault: true,
      defaultValue: "'value'",
    });
  },

  addColumnNullable(table: string, column: string): ParsedStatement {
    return makeStatement({
      type: StatementType.ALTER_TABLE,
      action: AlterTableAction.ADD_COLUMN,
      sql: `ALTER TABLE "${table}" ADD COLUMN "${column}" TEXT`,
      tableName: table,
      columnName: column,
      isNotNull: false,
    });
  },

  renameTable(table: string): ParsedStatement {
    return makeStatement({
      type: StatementType.ALTER_TABLE,
      action: AlterTableAction.RENAME_TABLE,
      sql: `ALTER TABLE "${table}" RENAME TO "new_name"`,
      tableName: table,
    });
  },

  changeColumnType(table: string, column: string): ParsedStatement {
    return makeStatement({
      type: StatementType.ALTER_TABLE,
      action: AlterTableAction.ALTER_COLUMN,
      sql: `ALTER TABLE "${table}" ALTER COLUMN "${column}" TYPE varchar(50)`,
      tableName: table,
      columnName: column,
    });
  },

  createIndex(table: string, indexName: string, concurrent = false): ParsedStatement {
    const concurrentlyStr = concurrent ? 'CONCURRENTLY ' : '';
    return makeStatement({
      type: StatementType.CREATE_INDEX,
      sql: `CREATE INDEX ${concurrentlyStr}"${indexName}" ON "${table}"("col")`,
      tableName: table,
      indexName,
      isConcurrent: concurrent,
    });
  },

  dropIndex(indexName: string): ParsedStatement {
    return makeStatement({
      type: StatementType.DROP_INDEX,
      sql: `DROP INDEX "${indexName}"`,
      tableName: '',
      indexName,
    });
  },

  createTable(table: string): ParsedStatement {
    return makeStatement({
      type: StatementType.CREATE_TABLE,
      sql: `CREATE TABLE "${table}" ("id" SERIAL PRIMARY KEY)`,
      tableName: table,
    });
  },

  varcharResize(table: string, column: string): ParsedStatement {
    return makeStatement({
      type: StatementType.ALTER_TABLE,
      action: AlterTableAction.ALTER_COLUMN,
      sql: `ALTER TABLE "${table}" ALTER COLUMN "${column}" TYPE VARCHAR(50)`,
      tableName: table,
      columnName: column,
    });
  },
};
