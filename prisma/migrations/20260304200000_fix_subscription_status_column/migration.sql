-- AlterTable: fix subscription status column
-- TEXT columns cannot have DEFAULT values in MySQL,
-- change to VARCHAR(255) which supports defaults
ALTER TABLE `subscription` MODIFY `status` VARCHAR(255) NULL DEFAULT 'incomplete';
