/*
  Warnings:

  - You are about to drop the `__drizzle_migrations` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterTable
ALTER TABLE `notification_target` MODIFY `type` ENUM('email', 'webpush', 'slack', 'webhook', 'discord', 'ntfy') NOT NULL;

-- AlterTable
ALTER TABLE `user_notification_preference` MODIFY `standard_channel` ENUM('push', 'whatsapp_message', 'whatsapp_call', 'ntfy_push') NOT NULL DEFAULT 'push',
    MODIFY `important_channel` ENUM('push', 'whatsapp_message', 'whatsapp_call', 'ntfy_push') NOT NULL DEFAULT 'push',
    MODIFY `critical_channel` ENUM('push', 'whatsapp_message', 'whatsapp_call', 'ntfy_push') NOT NULL DEFAULT 'push';

-- DropTable
DROP TABLE `__drizzle_migrations`;
