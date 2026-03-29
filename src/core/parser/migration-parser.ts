/**
 * Migration Parser — reads Prisma migration directories and parses SQL into structured statements.
 *
 * Prisma stores migrations as:
 *   prisma/migrations/
 *     20240315120000_add_users_table/
 *       migration.sql
 *     20240316140000_add_age_column/
 *       migration.sql
 *
 * This module:
 * 1. Discovers migration directories
 * 2. Reads the SQL files
 * 3. Parses SQL using pg-query-parser (libpg_query WASM)
 * 4. Extracts structured ParsedStatement objects
 */

import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { existsSync } from 'node:fs';
import type {
  MigrationFile,
  ParsedStatement,
  SchemaPilotConfig,
} from '../../types/index.js';
import { StatementType, AlterTableAction } from '../../types/index.js';

/** Prisma migration directory name pattern: YYYYMMDDHHMMSS_description */
const MIGRATION_DIR_PATTERN = /^(\d{14})_(.+)$/;
const MIGRATION_SQL_FILENAME = 'migration.sql';

export async function parseMigrations(config: SchemaPilotConfig): Promise<MigrationFile[]> {
  const migrationsDir = resolve(config.prismaDir, 'migrations');

  if (!existsSync(migrationsDir)) {
    throw new Error(
      `Migrations directory not found: ${migrationsDir}\n` +
        'Make sure "prismaDir" points to your Prisma directory (containing the migrations/ folder).',
    );
  }

  const entries = await readdir(migrationsDir, { withFileTypes: true });

  const migrationDirs = entries
    .filter((entry) => entry.isDirectory() && MIGRATION_DIR_PATTERN.test(entry.name))
    .sort((a, b) => a.name.localeCompare(b.name));

  if (migrationDirs.length === 0) {
    return [];
  }

  // Determine which migrations to analyze
  const dirsToAnalyze = config.analyzeAll
    ? migrationDirs
    : getMigrationsToAnalyze(migrationDirs, config);

  const migrations: MigrationFile[] = [];

  for (const dir of dirsToAnalyze) {
    if (config.ignore.includes(dir.name)) {
      continue;
    }

    const migration = await parseSingleMigration(migrationsDir, dir.name);
    if (migration) {
      migrations.push(migration);
    }
  }

  return migrations;
}

function getMigrationsToAnalyze(
  allDirs: { name: string }[],
  _config: SchemaPilotConfig,
): { name: string }[] {
  // Default: analyze only the last migration (most recently created)
  // This is the file-based heuristic — treats the latest as "pending"
  const last = allDirs[allDirs.length - 1];
  return last ? [last] : [];
}

async function parseSingleMigration(
  migrationsDir: string,
  dirName: string,
): Promise<MigrationFile | null> {
  const dirPath = join(migrationsDir, dirName);
  const filePath = join(dirPath, MIGRATION_SQL_FILENAME);

  if (!existsSync(filePath)) {
    return null;
  }

  const sql = await readFile(filePath, 'utf-8');
  const timestamp = dirName.substring(0, 14);

  const statements = await parseSQL(sql);

  return {
    name: dirName,
    dirPath,
    filePath,
    sql,
    timestamp,
    statements,
  };
}

/** Singleton PgQuery instance — initialized once, reused across calls */
let pgQueryInstance: Awaited<ReturnType<typeof import('pg-query-emscripten').default>> | null = null;

async function getPgQuery() {
  if (!pgQueryInstance) {
    const initPgQuery = (await import('pg-query-emscripten')).default;
    pgQueryInstance = await initPgQuery();
  }
  return pgQueryInstance;
}

async function parseSQL(sql: string): Promise<ParsedStatement[]> {
  const pgQuery = await getPgQuery();
  const result = pgQuery.parse(sql);

  if (result.error) {
    throw new Error(`SQL parse error: ${result.error.message ?? 'Unknown error'}`);
  }

  const statements: ParsedStatement[] = [];

  for (const stmt of result.parse_tree.stmts) {
    const node = stmt.stmt;
    if (!node) continue;

    const parsed = extractStatement(node, sql, stmt as unknown as Record<string, unknown>);
    if (parsed) {
      statements.push(parsed);
    }
  }

  return statements;
}

function extractStatement(
  node: Record<string, unknown>,
  fullSql: string,
  stmtWrapper: Record<string, unknown>,
): ParsedStatement | null {
  // Extract the SQL text for this specific statement
  const stmtLocation = stmtWrapper['stmt_location'] as number | undefined;
  const stmtLen = stmtWrapper['stmt_len'] as number | undefined;
  const stmtSql = stmtLen
    ? fullSql.substring(stmtLocation ?? 0, (stmtLocation ?? 0) + stmtLen)
    : fullSql.substring(stmtLocation ?? 0);

  if ('CreateStmt' in node) {
    return extractCreateTable(node['CreateStmt'] as Record<string, unknown>, stmtSql, node);
  }

  if ('RenameStmt' in node) {
    return extractRenameStmt(node['RenameStmt'] as Record<string, unknown>, stmtSql, node);
  }

  if ('AlterTableStmt' in node) {
    return extractAlterTable(node['AlterTableStmt'] as Record<string, unknown>, stmtSql, node);
  }

  if ('DropStmt' in node) {
    return extractDropStmt(node['DropStmt'] as Record<string, unknown>, stmtSql, node);
  }

  if ('IndexStmt' in node) {
    return extractCreateIndex(node['IndexStmt'] as Record<string, unknown>, stmtSql, node);
  }

  // Unrecognized statement — still track it
  return {
    type: StatementType.RAW,
    sql: stmtSql.trim(),
    tableName: '',
    rawNode: node,
  };
}

function extractCreateTable(
  createStmt: Record<string, unknown>,
  sql: string,
  rawNode: unknown,
): ParsedStatement {
  const relation = createStmt['relation'] as Record<string, unknown> | undefined;
  const tableName = (relation?.['relname'] as string) ?? '';

  return {
    type: StatementType.CREATE_TABLE,
    sql: sql.trim(),
    tableName,
    rawNode,
  };
}

function extractRenameStmt(
  renameStmt: Record<string, unknown>,
  sql: string,
  rawNode: unknown,
): ParsedStatement {
  const relation = renameStmt['relation'] as Record<string, unknown> | undefined;
  const tableName = (relation?.['relname'] as string) ?? '';
  const renameType = renameStmt['renameType'] as string | undefined;

  if (renameType === 'OBJECT_TABLE') {
    return {
      type: StatementType.ALTER_TABLE,
      sql: sql.trim(),
      tableName,
      action: AlterTableAction.RENAME_TABLE,
      rawNode,
    };
  }

  if (renameType === 'OBJECT_COLUMN') {
    return {
      type: StatementType.ALTER_TABLE,
      sql: sql.trim(),
      tableName,
      action: AlterTableAction.RENAME_COLUMN,
      columnName: renameStmt['subname'] as string | undefined,
      rawNode,
    };
  }

  return {
    type: StatementType.RAW,
    sql: sql.trim(),
    tableName,
    rawNode,
  };
}

function extractAlterTable(
  alterStmt: Record<string, unknown>,
  sql: string,
  rawNode: unknown,
): ParsedStatement {
  const relation = alterStmt['relation'] as Record<string, unknown> | undefined;
  const tableName = (relation?.['relname'] as string) ?? '';
  const cmds = (alterStmt['cmds'] as Array<Record<string, unknown>>) ?? [];

  const firstCmd = cmds[0];
  const alterCmd = firstCmd?.['AlterTableCmd'] as Record<string, unknown> | undefined;

  if (!alterCmd) {
    return {
      type: StatementType.ALTER_TABLE,
      sql: sql.trim(),
      tableName,
      rawNode,
    };
  }

  const subtype = alterCmd['subtype'] as string | undefined;

  // Extract column info from the ColumnDef inside 'def'
  const defWrapper = alterCmd['def'] as Record<string, unknown> | undefined;
  const columnDef = defWrapper?.['ColumnDef'] as Record<string, unknown> | undefined;
  const colName = (alterCmd['name'] as string) ?? (columnDef?.['colname'] as string) ?? undefined;

  const { action, dataType, isNotNull, hasDefault } = extractAlterDetails(subtype, columnDef);

  return {
    type: StatementType.ALTER_TABLE,
    sql: sql.trim(),
    tableName,
    action,
    columnName: colName,
    dataType,
    isNotNull,
    hasDefault,
    rawNode,
  };
}

function extractAlterDetails(
  subtype: string | undefined,
  columnDef: Record<string, unknown> | undefined,
): {
  action: AlterTableAction | undefined;
  dataType: string | undefined;
  isNotNull: boolean | undefined;
  hasDefault: boolean | undefined;
} {
  let action: AlterTableAction | undefined;
  let dataType: string | undefined;
  let isNotNull: boolean | undefined;
  let hasDefault: boolean | undefined;

  switch (subtype) {
    case 'AT_AddColumn':
      action = AlterTableAction.ADD_COLUMN;
      if (columnDef) {
        const constraints = columnDef['constraints'] as Array<Record<string, unknown>> | undefined;
        const typeName = columnDef['typeName'] as Record<string, unknown> | undefined;
        dataType = extractTypeName(typeName);
        isNotNull = constraints?.some((c) => {
          const constraint = c['Constraint'] as Record<string, unknown> | undefined;
          return constraint?.['contype'] === 'CONSTR_NOTNULL';
        });
        hasDefault = constraints?.some((c) => {
          const constraint = c['Constraint'] as Record<string, unknown> | undefined;
          return constraint?.['contype'] === 'CONSTR_DEFAULT';
        });
      }
      break;
    case 'AT_DropColumn':
      action = AlterTableAction.DROP_COLUMN;
      break;
    case 'AT_AlterColumnType':
      action = AlterTableAction.ALTER_COLUMN;
      break;
    case 'AT_SetNotNull':
    case 'AT_DropNotNull':
    case 'AT_ColumnDefault':
      action = AlterTableAction.ALTER_COLUMN;
      break;
    case 'AT_AddConstraint':
      action = AlterTableAction.ADD_CONSTRAINT;
      break;
    case 'AT_DropConstraint':
      action = AlterTableAction.DROP_CONSTRAINT;
      break;
  }

  return { action, dataType, isNotNull, hasDefault };
}

function extractTypeName(typeName: Record<string, unknown> | undefined): string | undefined {
  if (!typeName) return undefined;

  const names = typeName['names'] as Array<Record<string, unknown>> | undefined;
  if (!names) return undefined;

  // Type names are stored as a list of String nodes
  return names
    .map((n) => {
      const str = n['String'] as Record<string, unknown> | undefined;
      return (str?.['sval'] as string) ?? '';
    })
    .filter((s) => s && s !== 'pg_catalog')
    .join('.');
}

function extractDropStmt(
  dropStmt: Record<string, unknown>,
  sql: string,
  rawNode: unknown,
): ParsedStatement {
  const removeType = dropStmt['removeType'] as string | undefined;

  if (removeType === 'OBJECT_INDEX') {
    const objects = dropStmt['objects'] as Array<unknown> | undefined;
    const indexName = extractNameFromDropObjects(objects);

    return {
      type: StatementType.DROP_INDEX,
      sql: sql.trim(),
      tableName: '',
      indexName,
      rawNode,
    };
  }

  // DROP TABLE (OBJECT_TABLE) or other drop types
  const objects = dropStmt['objects'] as Array<unknown> | undefined;
  const tableName = extractNameFromDropObjects(objects);

  return {
    type: StatementType.DROP_TABLE,
    sql: sql.trim(),
    tableName: tableName ?? '',
    rawNode,
  };
}

function extractNameFromDropObjects(objects: Array<unknown> | undefined): string | undefined {
  if (!objects || objects.length === 0) return undefined;

  // pg-query-emscripten v5 wraps objects in { List: { items: [...] } }
  const firstObj = objects[0] as Record<string, unknown> | undefined;
  if (!firstObj) return undefined;

  const list = firstObj['List'] as Record<string, unknown> | undefined;
  if (list) {
    const items = list['items'] as Array<Record<string, unknown>> | undefined;
    if (!items || items.length === 0) return undefined;
    const lastItem = items[items.length - 1];
    const str = lastItem?.['String'] as Record<string, unknown> | undefined;
    return (str?.['sval'] as string) ?? undefined;
  }

  // Fallback: old format (array of String nodes)
  if (Array.isArray(firstObj)) {
    const lastPart = firstObj[firstObj.length - 1] as Record<string, unknown> | undefined;
    const str = lastPart?.['String'] as Record<string, unknown> | undefined;
    return (str?.['sval'] as string) ?? undefined;
  }

  return undefined;
}

function extractCreateIndex(
  indexStmt: Record<string, unknown>,
  sql: string,
  rawNode: unknown,
): ParsedStatement {
  const relation = indexStmt['relation'] as Record<string, unknown> | undefined;
  const tableName = (relation?.['relname'] as string) ?? '';
  const indexName = (indexStmt['idxname'] as string) ?? undefined;
  const concurrent = (indexStmt['concurrent'] as boolean) ?? false;

  return {
    type: StatementType.CREATE_INDEX,
    sql: sql.trim(),
    tableName,
    indexName,
    isConcurrent: concurrent,
    rawNode,
  };
}
