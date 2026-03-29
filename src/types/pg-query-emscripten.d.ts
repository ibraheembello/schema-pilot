declare module 'pg-query-emscripten' {
  interface ParseResult {
    parse_tree: {
      version: number;
      stmts: StmtWrapper[];
    };
    stderr_buffer: string;
    error: ParseError | null;
  }

  interface StmtWrapper {
    stmt: Record<string, unknown>;
    stmt_location?: number;
    stmt_len?: number;
  }

  interface ParseError {
    message?: string;
    cursorpos?: number;
  }

  interface PgQuery {
    parse(sql: string): ParseResult;
    normalize(sql: string): string;
  }

  function initPgQuery(): Promise<PgQuery>;
  export default initPgQuery;
}
