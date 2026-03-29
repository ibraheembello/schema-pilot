/**
 * Rule: no-not-null-without-default
 *
 * Detects ADD COLUMN with NOT NULL but no DEFAULT value.
 * This fails on tables with existing rows because PostgreSQL cannot
 * fill in the new column for existing rows without a default.
 *
 * On an empty table this is fine, but we flag it because:
 * - Development tables may be empty but production won't be
 * - The migration will crash on deploy if the table has any rows
 * - This is one of the most common "works in dev, fails in prod" bugs
 */

import type { ParsedStatement, RuleContext, RuleViolation } from '../types/index.js';
import { AlterTableAction, Severity, StatementType } from '../types/index.js';

export const noNotNullWithoutDefault = {
  id: 'no-not-null-without-default',
  name: 'No NOT NULL Without Default',
  description: 'Detects ADD COLUMN with NOT NULL constraint but no DEFAULT value',
  defaultSeverity: Severity.HIGH,

  check(statement: ParsedStatement, context: RuleContext): RuleViolation | null {
    if (statement.type !== StatementType.ALTER_TABLE) return null;
    if (statement.action !== AlterTableAction.ADD_COLUMN) return null;
    if (!statement.isNotNull) return null;
    if (statement.hasDefault) return null;

    const columnRef = statement.columnName
      ? `"${statement.tableName}.${statement.columnName}"`
      : `a column on "${statement.tableName}"`;

    const typeRef = statement.dataType ? ` (${statement.dataType})` : '';

    return {
      ruleId: this.id,
      severity: this.defaultSeverity,
      message:
        `ADD COLUMN ${columnRef}${typeRef} is NOT NULL but has no DEFAULT value. ` +
        'This will fail on tables with existing rows.',
      suggestion:
        'Either:\n' +
        '  1. Add a DEFAULT value: ALTER TABLE ... ADD COLUMN col TYPE NOT NULL DEFAULT value\n' +
        '  2. Add the column as nullable first, backfill data, then set NOT NULL:\n' +
        '     - Migration 1: ADD COLUMN col TYPE (nullable)\n' +
        '     - Migration 2: UPDATE table SET col = default_value WHERE col IS NULL\n' +
        '     - Migration 3: ALTER COLUMN col SET NOT NULL',
      statement,
      migrationName: context.migration.name,
    };
  },
} satisfies import('../types/index.js').Rule;
