-- Rename table
ALTER TABLE "posts" RENAME TO "articles";

-- Change column type
ALTER TABLE "users" ALTER COLUMN "name" TYPE varchar(50);

-- Drop index
DROP INDEX "users_email_key";

-- Safe: concurrent index
CREATE INDEX CONCURRENTLY "articles_title_idx" ON "articles"("title");
