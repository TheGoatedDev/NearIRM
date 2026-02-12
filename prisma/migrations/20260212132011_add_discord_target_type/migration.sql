-- AlterTable: Add 'discord' to NotificationTargetType enum
ALTER TABLE `notification_target` MODIFY COLUMN `type` ENUM('email', 'webpush', 'slack', 'webhook', 'discord') NOT NULL;
