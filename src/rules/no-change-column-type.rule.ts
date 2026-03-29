/**
 * Rule: no-change-column-type
 *
 * Detects ALTER COLUMN ... TYPE operations that change a column's data type.
 * This is dangerous because:
 * - PostgreSQL rewrites the entire table for most type changes
 * - On large tables, this locks the table for minutes/hours
 * - If the cast fails for any row, the entire migration fails
 * - Application code expecting the old type will break
 *
 * Some type changes are safe (e.g., varchar(50) → varchar(100)),
 * but we flag all type changes and let the developer assess.
 */

import type { ParsedStatement, RuleContext, RuleViolation } from '../types/index.js';
import { AlterTableAction, Severity, StatementType } from '../types/index.js';

export const noChangeColumnType = {
  id: 'no-change-column-type',
  name: 'No Change Column Type',
  description: 'Detects column type changes that may require full table rewrites',
  defaultSeverity: Severity.HIGH,

  check(statement: ParsedStatement, context: RuleContext): RuleViolation | null {
    if (statement.type !== StatementType.ALTER_TABLE) return null;
    if (statement.action !== AlterTableAction.ALTER_COLUMN) return null;

    // Only flag if we can detect a type change from the SQL
    const sql = statement.sql.toUpperCase();
    if (!sql.includes('TYPE') && !sql.includes('USING')) return null;

    const columnRef = statement.columnName
      ? `"${statement.tableName}.${statement.columnName}"`
      : `a column on "${statement.tableName}"`;

    return {
      ruleId: this.id,
      severity: this.defaultSeverity,
      message:
        `Changing the type of ${columnRef} may require a full table rewrite. ` +
        'On large tables, this will lock the table and block all reads/writes.',
      suggestion:
        'For large tables, consider a multi-step approach:\n' +
        '  1. Add a new column with the desired type\n' +
        '  2. Backfill data from the old column (in batches)\n' +
        '  3. Update application code to read from the new column\n' +
        '  4. Drop the old column in a later migration\n' +
        '  Note: Some type changes are safe (e.g., widening varchar). Assess carefully.',
      statement,
      migrationName: context.migration.name,
    };
  },
} satisfies import('../types/index.js').Rule;
