# Schema Pilot

[![npm version](https://img.shields.io/npm/v/schema-pilot.svg)](https://www.npmjs.com/package/schema-pilot)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Node.js CI](https://github.com/ibraheembello/schema-pilot/actions/workflows/ci.yml/badge.svg)](https://github.com/ibraheembello/schema-pilot/actions/workflows/ci.yml)

Migration safety analysis for Prisma + PostgreSQL. Catch dangerous database changes before they reach production.

Schema Pilot reads your Prisma migration SQL files, detects risky patterns (data loss, table locks, missing defaults), and gives you clear, actionable suggestions to fix them.

## Why

Prisma generates migrations automatically, but it does not warn you when those migrations are dangerous. Common issues that only surface in production:

- **Dropping a column** permanently deletes all data in it
- **Adding a NOT NULL column without a DEFAULT** fails on tables with existing rows
- **Creating an index without CONCURRENTLY** locks the table for writes
- **Renaming a table** breaks every query referencing the old name

Schema Pilot catches these before you deploy.

## Quick Start

```bash
# Analyze your latest migration
npx schema-pilot analyze

# CI mode (exits with code 1 if issues found)
npx schema-pilot check

# Generate a config file
npx schema-pilot init
```

## Example Output

```
Schema Pilot — Migration Safety Report
1 migration(s), 6 statement(s) analyzed

20240315120000_dangerous_changes

  CRITICAL  DROP COLUMN on "users.name" will permanently delete all data in this column.
            Rule: no-drop-column

            Suggestion:
            Instead of dropping directly:
              1. Rename the column (e.g., _old_columnname) in one migration
              2. Deploy and verify no code references the old column
              3. Drop the renamed column in a separate, later migration

  HIGH      ADD COLUMN "users.age" (int4) is NOT NULL but has no DEFAULT value.
            This will fail on tables with existing rows.
            Rule: no-not-null-without-default

╭─────────────────────────────────────────────────╮
│  FAILED  1 critical, 1 high, 1 medium (3 total) │
╰─────────────────────────────────────────────────╯
```

## Installation

```bash
# npm
npm install --save-dev schema-pilot

# pnpm
pnpm add -D schema-pilot

# yarn
yarn add -D schema-pilot
```

Or run directly with `npx`:

```bash
npx schema-pilot analyze
```

## Commands

### `schema-pilot analyze`

Analyze pending migrations and display a safety report.

```bash
schema-pilot analyze [options]

Options:
  -d, --dir <path>     Path to Prisma directory (default: "./prisma")
  -f, --format <type>  Output format: terminal, json, markdown (default: "terminal")
  --all                Analyze all migrations, not just pending
  --db-url <url>       Database URL for accurate pending detection
```

### `schema-pilot check`

CI-friendly analysis. Same as `analyze` but exits with code 1 if issues exceed the configured severity threshold.

```bash
# In your CI pipeline
schema-pilot check

# Exit codes:
#   0 = passed
#   1 = failed (issues found)
#   2 = error (analysis could not run)
```

### `schema-pilot init`

Generate a `.schemapilotrc.json` config file with sensible defaults.

```bash
schema-pilot init
schema-pilot init --force  # overwrite existing
```

## Configuration

Create a `.schemapilotrc.json` in your project root:

```json
{
  "prismaDir": "./prisma",
  "rules": {
    "no-drop-column": "critical",
    "no-drop-table": "critical",
    "no-not-null-without-default": "high",
    "no-change-column-type": "high",
    "no-rename-table": "high",
    "no-varchar-resize-down": "high",
    "no-index-not-concurrently": "medium",
    "no-drop-index": "medium"
  },
  "thresholds": {
    "failSeverity": "high"
  },
  "ignore": [],
  "output": "terminal"
}
```

### Rule Severity Levels

Set any rule to `"off"` to disable it, or override its severity:

| Level | Meaning |
|-------|---------|
| `critical` | Will cause data loss or extended downtime |
| `high` | Likely to cause issues in production |
| `medium` | Could cause issues under certain conditions |
| `low` | Minor concern, best practice |
| `info` | Informational |
| `off` | Disable the rule |

### Fail Severity Threshold

The `failSeverity` threshold determines when `schema-pilot check` returns exit code 1. Default is `"high"`, meaning any `critical` or `high` violation will fail the check.

## Built-in Rules

| Rule | Default | What it Detects |
|------|---------|----------------|
| `no-drop-column` | critical | `DROP COLUMN` — permanent data loss |
| `no-drop-table` | critical | `DROP TABLE` — destroys entire table |
| `no-not-null-without-default` | high | `ADD COLUMN NOT NULL` without `DEFAULT` — fails on existing rows |
| `no-change-column-type` | high | `ALTER COLUMN TYPE` — may require full table rewrite and lock |
| `no-rename-table` | high | `RENAME TABLE` — breaks all existing queries |
| `no-varchar-resize-down` | high | Reducing `VARCHAR`/`CHAR` size — may truncate data |
| `no-index-not-concurrently` | medium | `CREATE INDEX` without `CONCURRENTLY` — locks table for writes |
| `no-drop-index` | medium | `DROP INDEX` — may cause query performance regression |

## Programmatic API

```typescript
import { analyze } from 'schema-pilot';

const report = await analyze({
  prismaDir: './prisma',
  rules: { 'no-drop-column': 'off' },
});

if (!report.passed) {
  console.error(`${report.summary.critical} critical issues found`);
  process.exit(1);
}
```

## CI/CD Integration

### GitHub Actions

```yaml
- name: Check migration safety
  run: npx schema-pilot check
```

### With JSON output for parsing

```yaml
- name: Check migration safety
  run: npx schema-pilot check --format json > migration-report.json
```

### As a PR comment (Markdown output)

```yaml
- name: Migration safety report
  run: npx schema-pilot analyze --format markdown >> $GITHUB_STEP_SUMMARY
```

## Output Formats

| Format | Flag | Use Case |
|--------|------|----------|
| Terminal | `--format terminal` | Local development (default) |
| JSON | `--format json` | CI pipelines, programmatic parsing |
| Markdown | `--format markdown` | PR comments, GitHub Actions summaries |

## Requirements

- Node.js 18+
- Prisma migrations directory with `.sql` files

## Contributing

Contributions are welcome! Please open an issue or submit a pull request on [GitHub](https://github.com/ibraheembello/schema-pilot).

## Links

- [npm package](https://www.npmjs.com/package/schema-pilot)
- [GitHub repository](https://github.com/ibraheembello/schema-pilot)
- [Issue tracker](https://github.com/ibraheembello/schema-pilot/issues)

## License

MIT
