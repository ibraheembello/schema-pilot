/**
 * Rule: no-index-not-concurrently
 *
 * Detects CREATE INDEX without CONCURRENTLY.
 * Non-concurrent index creation locks the table for writes:
 * - On small tables: barely noticeable
 * - On large tables: can block writes for minutes/hours
 *
 * CONCURRENTLY avoids the write lock (takes longer but doesn't block).
 *
 * Note: Prisma does NOT generate CONCURRENTLY by default.
 * This is a common "works in dev, blocks prod" issue.
 *
 * Caveat: CREATE INDEX CONCURRENTLY cannot run inside a transaction,
 * so the migration.sql needs -- CreateIndex at the top for Prisma.
 */

import type { ParsedStatement, RuleContext, RuleViolation } from '../types/index.js';
import { Severity, StatementType } from '../types/index.js';

export const noIndexNotConcurrently = {
  id: 'no-index-not-concurrently',
  name: 'No Index Without CONCURRENTLY',
  description: 'Detects CREATE INDEX without CONCURRENTLY which locks the table for writes',
  defaultSeverity: Severity.MEDIUM,

  check(statement: ParsedStatement, context: RuleContext): RuleViolation | null {
    if (statement.type !== StatementType.CREATE_INDEX) return null;
    if (statement.isConcurrent) return null;

    const indexRef = statement.indexName
      ? `"${statement.indexName}" on "${statement.tableName}"`
      : `on "${statement.tableName}"`;

    return {
      ruleId: this.id,
      severity: this.defaultSeverity,
      message:
        `CREATE INDEX ${indexRef} without CONCURRENTLY will lock the table for writes ` +
        'until the index is built. On large tables this can take minutes or hours.',
      suggestion:
        'Use CREATE INDEX CONCURRENTLY instead:\n' +
        '  1. Add "-- CreateIndex" as the first line of migration.sql\n' +
        '     (tells Prisma not to wrap in a transaction)\n' +
        '  2. Change to: CREATE INDEX CONCURRENTLY ...\n' +
        '  Note: CONCURRENTLY cannot run inside a transaction block.',
      statement,
      migrationName: context.migration.name,
    };
  },
} satisfies import('../types/index.js').Rule;
