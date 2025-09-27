-- Fix typo: rename firendId to friendId in GroupBalance table
-- This is a critical fix for the misspelled column name

-- Drop the existing primary key constraint
ALTER TABLE "GroupBalance" DROP CONSTRAINT "GroupBalance_pkey";

-- Rename the column
ALTER TABLE "GroupBalance" RENAME COLUMN "firendId" TO "friendId";

-- Recreate the primary key with the corrected column name
ALTER TABLE "GroupBalance" ADD CONSTRAINT "GroupBalance_pkey" PRIMARY KEY ("groupId", "currency", "friendId", "userId");

