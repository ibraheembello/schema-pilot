import { describe, it, expect } from 'vitest';
import { parseMigrations } from '../../../src/core/parser/migration-parser.js';
import { DEFAULT_CONFIG, StatementType, AlterTableAction } from '../../../src/types/index.js';
import { FIXTURES_PRISMA_DIR } from '../../helpers.js';

describe('migration-parser', () => {
  const baseConfig = { ...DEFAULT_CONFIG, prismaDir: FIXTURES_PRISMA_DIR };

  describe('parseMigrations', () => {
    it('parses the latest migration by default', async () => {
      const migrations = await parseMigrations(baseConfig);

      expect(migrations).toHaveLength(1);
      expect(migrations[0]!.name).toBe('20240401000000_mixed_operations');
    });

    it('parses all migrations when analyzeAll is true', async () => {
      const migrations = await parseMigrations({ ...baseConfig, analyzeAll: true });

      expect(migrations).toHaveLength(3);
      expect(migrations[0]!.name).toBe('20240101000000_safe_init');
      expect(migrations[1]!.name).toBe('20240315120000_dangerous_changes');
      expect(migrations[2]!.name).toBe('20240401000000_mixed_operations');
    });

    it('skips ignored migrations', async () => {
      const config = {
        ...baseConfig,
        analyzeAll: true,
        ignore: ['20240101000000_safe_init'],
      };
      const migrations = await parseMigrations(config);

      expect(migrations).toHaveLength(2);
      expect(migrations[0]!.name).toBe('20240315120000_dangerous_changes');
    });

    it('throws if migrations directory does not exist', async () => {
      const config = { ...baseConfig, prismaDir: '/nonexistent/path' };

      await expect(parseMigrations(config)).rejects.toThrow('Migrations directory not found');
    });
  });

  describe('SQL parsing', () => {
    it('parses CREATE TABLE statements', async () => {
      const config = {
        ...baseConfig,
        analyzeAll: true,
        ignore: ['20240315120000_dangerous_changes', '20240401000000_mixed_operations'],
      };
      const migrations = await parseMigrations(config);
      const stmts = migrations[0]!.statements;

      const createStmts = stmts.filter((s) => s.type === StatementType.CREATE_TABLE);
      expect(createStmts.length).toBeGreaterThanOrEqual(2);
      expect(createStmts.some((s) => s.tableName === 'users')).toBe(true);
      expect(createStmts.some((s) => s.tableName === 'posts')).toBe(true);
    });

    it('parses DROP COLUMN with correct table and column names', async () => {
      const config = {
        ...baseConfig,
        analyzeAll: true,
        ignore: ['20240101000000_safe_init', '20240401000000_mixed_operations'],
      };
      const migrations = await parseMigrations(config);
      const stmts = migrations[0]!.statements;

      const dropCol = stmts.find(
        (s) => s.type === StatementType.ALTER_TABLE && s.action === AlterTableAction.DROP_COLUMN,
      );
      expect(dropCol).toBeDefined();
      expect(dropCol!.tableName).toBe('users');
      expect(dropCol!.columnName).toBe('name');
    });

    it('parses ADD COLUMN NOT NULL without DEFAULT correctly', async () => {
      const config = {
        ...baseConfig,
        analyzeAll: true,
        ignore: ['20240101000000_safe_init', '20240401000000_mixed_operations'],
      };
      const migrations = await parseMigrations(config);
      const stmts = migrations[0]!.statements;

      const addNotNull = stmts.find(
        (s) =>
          s.type === StatementType.ALTER_TABLE &&
          s.action === AlterTableAction.ADD_COLUMN &&
          s.isNotNull === true &&
          !s.hasDefault,
      );
      expect(addNotNull).toBeDefined();
      expect(addNotNull!.tableName).toBe('users');
      expect(addNotNull!.columnName).toBe('age');
    });

    it('parses ADD COLUMN NOT NULL WITH DEFAULT correctly', async () => {
      const config = {
        ...baseConfig,
        analyzeAll: true,
        ignore: ['20240101000000_safe_init', '20240401000000_mixed_operations'],
      };
      const migrations = await parseMigrations(config);
      const stmts = migrations[0]!.statements;

      const addWithDefault = stmts.find(
        (s) =>
          s.type === StatementType.ALTER_TABLE &&
          s.action === AlterTableAction.ADD_COLUMN &&
          s.isNotNull === true &&
          s.hasDefault === true,
      );
      expect(addWithDefault).toBeDefined();
      expect(addWithDefault!.tableName).toBe('users');
      expect(addWithDefault!.columnName).toBe('status');
    });

    it('parses DROP TABLE with correct table name', async () => {
      const config = {
        ...baseConfig,
        analyzeAll: true,
        ignore: ['20240101000000_safe_init', '20240401000000_mixed_operations'],
      };
      const migrations = await parseMigrations(config);
      const stmts = migrations[0]!.statements;

      const dropTable = stmts.find((s) => s.type === StatementType.DROP_TABLE);
      expect(dropTable).toBeDefined();
      expect(dropTable!.tableName).toBe('posts');
    });

    it('parses CREATE INDEX correctly', async () => {
      const config = {
        ...baseConfig,
        analyzeAll: true,
        ignore: ['20240101000000_safe_init', '20240401000000_mixed_operations'],
      };
      const migrations = await parseMigrations(config);
      const stmts = migrations[0]!.statements;

      const createIdx = stmts.find((s) => s.type === StatementType.CREATE_INDEX);
      expect(createIdx).toBeDefined();
      expect(createIdx!.tableName).toBe('posts');
      expect(createIdx!.indexName).toBe('posts_author_id_idx');
      expect(createIdx!.isConcurrent).toBe(false);
    });
  });
});
