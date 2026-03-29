-- Drop column (data loss)
ALTER TABLE "users" DROP COLUMN "name";

-- Add NOT NULL without default (fails on existing rows)
ALTER TABLE "users" ADD COLUMN "age" INTEGER NOT NULL;

-- Safe: nullable column
ALTER TABLE "users" ADD COLUMN "bio" TEXT;

-- Safe: NOT NULL with default
ALTER TABLE "users" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'active';

-- Index without CONCURRENTLY
CREATE INDEX "posts_author_id_idx" ON "posts"("author_id");

-- Drop table
DROP TABLE "posts";
