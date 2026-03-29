/**
 * Rule: no-drop-index
 *
 * Detects DROP INDEX operations.
 * Dropping an index can cause severe performance regression:
 * - Queries that relied on the index become full table scans
 * - This may not be noticed until production traffic hits
 * - The performance impact can be 100-1000x slower
 */

import type { ParsedStatement, RuleContext, RuleViolation } from '../types/index.js';
import { Severity, StatementType } from '../types/index.js';

export const noDropIndex = {
  id: 'no-drop-index',
  name: 'No Drop Index',
  description: 'Detects DROP INDEX operations that may cause query performance regression',
  defaultSeverity: Severity.MEDIUM,

  check(statement: ParsedStatement, context: RuleContext): RuleViolation | null {
    if (statement.type !== StatementType.DROP_INDEX) return null;

    const indexRef = statement.indexName ? `"${statement.indexName}"` : 'an index';

    return {
      ruleId: this.id,
      severity: this.defaultSeverity,
      message:
        `DROP INDEX ${indexRef} may cause significant query performance regression. ` +
        'Queries that depended on this index will fall back to sequential scans.',
      suggestion:
        'Before dropping an index:\n' +
        '  1. Check which queries use this index (pg_stat_user_indexes)\n' +
        '  2. Run EXPLAIN ANALYZE on those queries without the index\n' +
        '  3. If the index is truly unused, safe to drop\n' +
        '  4. Consider marking it as INVALID first to test impact',
      statement,
      migrationName: context.migration.name,
    };
  },
} satisfies import('../types/index.js').Rule;
