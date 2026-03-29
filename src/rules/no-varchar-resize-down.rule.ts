/**
 * Rule: no-varchar-resize-down
 *
 * Detects reducing the size of a VARCHAR/CHAR column.
 * Shrinking a string column is dangerous because:
 * - Existing data that exceeds the new limit will cause the migration to fail
 * - PostgreSQL rewrites the entire table to enforce the new constraint
 * - The table is locked during the rewrite
 *
 * Widening a VARCHAR is always safe and doesn't rewrite the table.
 */

import type { ParsedStatement, RuleContext, RuleViolation } from '../types/index.js';
import { AlterTableAction, Severity, StatementType } from '../types/index.js';

export const noVarcharResizeDown = {
  id: 'no-varchar-resize-down',
  name: 'No VARCHAR Resize Down',
  description: 'Detects reducing VARCHAR/CHAR column size which may truncate existing data',
  defaultSeverity: Severity.HIGH,

  check(statement: ParsedStatement, context: RuleContext): RuleViolation | null {
    if (statement.type !== StatementType.ALTER_TABLE) return null;
    if (statement.action !== AlterTableAction.ALTER_COLUMN) return null;

    // Check SQL for varchar/character varying type changes
    // We look for patterns like ALTER COLUMN ... TYPE varchar(N) or character varying(N)
    const sql = statement.sql.toUpperCase();
    const hasTypeChange = sql.includes('TYPE');
    const hasVarchar = sql.includes('VARCHAR') || sql.includes('CHARACTER VARYING') || sql.includes('CHAR');

    if (!hasTypeChange || !hasVarchar) return null;

    // We can't definitively know if it's shrinking without the old schema,
    // but any VARCHAR type change is worth flagging
    const columnRef = statement.columnName
      ? `"${statement.tableName}.${statement.columnName}"`
      : `a column on "${statement.tableName}"`;

    return {
      ruleId: this.id,
      severity: this.defaultSeverity,
      message:
        `Changing the VARCHAR/CHAR type of ${columnRef} may fail if existing data ` +
        'exceeds the new size limit. PostgreSQL will rewrite the entire table.',
      suggestion:
        'Before resizing a string column:\n' +
        '  1. Check max data length: SELECT MAX(LENGTH(col)) FROM table\n' +
        '  2. If shrinking: ensure no rows exceed the new limit\n' +
        '  3. If widening: this is always safe (no table rewrite needed)\n' +
        '  4. Consider adding a CHECK constraint instead of reducing the type size',
      statement,
      migrationName: context.migration.name,
    };
  },
} satisfies import('../types/index.js').Rule;
