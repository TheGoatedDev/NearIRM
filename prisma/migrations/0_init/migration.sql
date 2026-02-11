-- CreateTable
CREATE TABLE `__drizzle_migrations` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `hash` TEXT NOT NULL,
    `created_at` BIGINT NULL,

    UNIQUE INDEX `id`(`id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `account` (
    `id` VARCHAR(36) NOT NULL,
    `account_id` TEXT NOT NULL,
    `provider_id` TEXT NOT NULL,
    `user_id` VARCHAR(36) NOT NULL,
    `access_token` TEXT NULL,
    `refresh_token` TEXT NULL,
    `id_token` TEXT NULL,
    `access_token_expires_at` TIMESTAMP(3) NULL,
    `refresh_token_expires_at` TIMESTAMP(3) NULL,
    `scope` TEXT NULL,
    `password` TEXT NULL,
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),
    `updated_at` TIMESTAMP(3) NOT NULL,

    INDEX `account_userId_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `acknowledgment_token` (
    `id` VARCHAR(24) NOT NULL,
    `alert_id` VARCHAR(24) NOT NULL,
    `token_hash` VARCHAR(64) NOT NULL,
    `expires_at` TIMESTAMP(3) NOT NULL,
    `used_at` TIMESTAMP(3) NULL,
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),

    INDEX `ack_token_alert_idx`(`alert_id`),
    INDEX `ack_token_expires_idx`(`expires_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `alert` (
    `id` VARCHAR(24) NOT NULL,
    `organization_id` VARCHAR(36) NOT NULL,
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),
    `updated_at` TIMESTAMP(3) NULL,
    `integration_id` VARCHAR(24) NOT NULL,
    `incident_key` VARCHAR(64) NOT NULL,
    `alertname` VARCHAR(255) NOT NULL,
    `alert_severity` ENUM('critical', 'high', 'medium', 'low', 'info') NOT NULL,
    `alert_state` ENUM('firing', 'acknowledged', 'resolved') NOT NULL DEFAULT 'firing',
    `labels` JSON NOT NULL,
    `annotations` JSON NULL,
    `source` VARCHAR(50) NOT NULL,
    `raw_payload` JSON NULL,
    `occurrence_count` INTEGER NOT NULL DEFAULT 1,
    `first_seen_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),
    `last_seen_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),
    `acknowledged_at` TIMESTAMP(3) NULL,
    `acknowledged_by` VARCHAR(36) NULL,
    `resolved_at` TIMESTAMP(3) NULL,

    INDEX `alert_acknowledged_by_user_id_fk`(`acknowledged_by`),
    INDEX `alert_incident_key_idx`(`incident_key`),
    INDEX `alert_integration_idx`(`integration_id`),
    INDEX `alert_last_seen_idx`(`last_seen_at`),
    INDEX `alert_org_idx`(`organization_id`),
    INDEX `alert_severity_idx`(`alert_severity`),
    INDEX `alert_state_idx`(`alert_state`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `alert_audit_log` (
    `id` VARCHAR(24) NOT NULL,
    `alert_id` VARCHAR(24) NOT NULL,
    `action` VARCHAR(100) NOT NULL,
    `actor_id` VARCHAR(36) NULL,
    `metadata` TEXT NULL,
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),

    INDEX `alert_audit_alert_idx`(`alert_id`),
    INDEX `alert_audit_created_idx`(`created_at`),
    INDEX `alert_audit_log_actor_id_user_id_fk`(`actor_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `alert_delivery` (
    `id` VARCHAR(24) NOT NULL,
    `organization_id` VARCHAR(24) NOT NULL,
    `alert_id` VARCHAR(24) NOT NULL,
    `target_id` VARCHAR(24) NOT NULL,
    `status` ENUM('pending', 'sent', 'failed') NOT NULL,
    `error` TEXT NULL,
    `sent_at` TIMESTAMP(0) NULL,
    `created_at` TIMESTAMP(0) NOT NULL,

    INDEX `alert_delivery_target_id_notification_target_id_fk`(`target_id`),
    INDEX `delivery_alert_idx`(`alert_id`),
    INDEX `delivery_org_idx`(`organization_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `alert_escalation` (
    `id` VARCHAR(24) NOT NULL,
    `alert_id` VARCHAR(24) NOT NULL,
    `policy_id` VARCHAR(24) NULL,
    `current_step_number` INTEGER NOT NULL,
    `escalation_status` ENUM('active', 'acknowledged', 'exhausted', 'suppressed') NOT NULL,
    `started_at` TIMESTAMP(3) NOT NULL,
    `last_escalated_at` TIMESTAMP(3) NULL,
    `acknowledged_at` TIMESTAMP(3) NULL,
    `acknowledged_by` VARCHAR(36) NULL,
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),
    `updated_at` TIMESTAMP(3) NULL,

    INDEX `alert_escalation_acknowledged_by_user_id_fk`(`acknowledged_by`),
    INDEX `escalation_alert_idx`(`alert_id`),
    INDEX `escalation_policy_idx`(`policy_id`),
    INDEX `escalation_status_idx`(`escalation_status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `integration` (
    `id` VARCHAR(24) NOT NULL,
    `organization_id` VARCHAR(36) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `integration_type` ENUM('grafana', 'generic', 'signoz') NOT NULL,
    `api_key_hash` VARCHAR(64) NOT NULL,
    `api_key_prefix` VARCHAR(8) NOT NULL,
    `is_enabled` BOOLEAN NOT NULL DEFAULT true,
    `severity_mapping` JSON NULL,
    `dedup_window_hours` INTEGER NOT NULL DEFAULT 24,
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),
    `updated_at` TIMESTAMP(3) NULL,

    INDEX `integration_enabled_idx`(`is_enabled`),
    INDEX `integration_org_idx`(`organization_id`),
    INDEX `integration_type_idx`(`integration_type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `invitation` (
    `id` VARCHAR(36) NOT NULL,
    `organization_id` VARCHAR(36) NOT NULL,
    `email` VARCHAR(255) NOT NULL,
    `role` VARCHAR(255) NULL,
    `status` VARCHAR(255) NOT NULL DEFAULT 'pending',
    `expires_at` TIMESTAMP(3) NOT NULL,
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),
    `inviter_id` VARCHAR(36) NOT NULL,

    INDEX `invitation_email_idx`(`email`),
    INDEX `invitation_inviter_id_user_id_fk`(`inviter_id`),
    INDEX `invitation_organizationId_idx`(`organization_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `member` (
    `id` VARCHAR(36) NOT NULL,
    `organization_id` VARCHAR(36) NOT NULL,
    `user_id` VARCHAR(36) NOT NULL,
    `role` VARCHAR(255) NOT NULL DEFAULT 'member',
    `created_at` TIMESTAMP(3) NOT NULL,

    INDEX `member_organizationId_idx`(`organization_id`),
    INDEX `member_userId_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notification_delivery` (
    `id` VARCHAR(24) NOT NULL,
    `alert_id` VARCHAR(24) NOT NULL,
    `escalation_id` VARCHAR(24) NULL,
    `user_id` VARCHAR(36) NOT NULL,
    `channel` VARCHAR(20) NOT NULL,
    `destination` VARCHAR(255) NOT NULL,
    `tier` VARCHAR(20) NOT NULL,
    `delivery_status` ENUM('pending', 'sending', 'sent', 'delivered', 'read', 'failed') NOT NULL,
    `sent_at` TIMESTAMP(3) NULL,
    `delivered_at` TIMESTAMP(3) NULL,
    `read_at` TIMESTAMP(3) NULL,
    `provider_message_id` VARCHAR(255) NULL,
    `error` TEXT NULL,
    `attempt_number` INTEGER NOT NULL DEFAULT 1,
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),
    `updated_at` TIMESTAMP(3) NULL,

    INDEX `notification_delivery_alert_user_idx`(`alert_id`, `user_id`),
    INDEX `notification_delivery_escalation_id_alert_escalation_id_fk`(`escalation_id`),
    INDEX `notification_delivery_provider_msg_idx`(`provider_message_id`),
    INDEX `notification_delivery_status_idx`(`delivery_status`),
    INDEX `notification_delivery_user_id_user_id_fk`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notification_policy` (
    `id` VARCHAR(24) NOT NULL,
    `organization_id` VARCHAR(36) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `description` TEXT NULL,
    `position` INTEGER NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `is_default` BOOLEAN NOT NULL DEFAULT false,
    `matching_rules` JSON NOT NULL,
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),
    `updated_at` TIMESTAMP(3) NULL,
    `auto_resolve_timeout_minutes` INTEGER NULL,
    `re_ack_behavior` ENUM('clear_on_fire', 'keep_acknowledged') NOT NULL DEFAULT 'keep_acknowledged',

    INDEX `policy_active_idx`(`is_active`),
    INDEX `policy_default_idx`(`organization_id`, `is_default`),
    INDEX `policy_org_position_idx`(`organization_id`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notification_target` (
    `id` VARCHAR(24) NOT NULL,
    `organization_id` VARCHAR(24) NOT NULL,
    `name` VARCHAR(128) NOT NULL,
    `type` ENUM('email', 'webpush', 'slack', 'webhook') NOT NULL,
    `config` JSON NOT NULL,
    `enabled` BOOLEAN NOT NULL,
    `created_by_id` VARCHAR(24) NOT NULL,
    `created_at` TIMESTAMP(0) NOT NULL,

    INDEX `notification_target_created_by_id_user_id_fk`(`created_by_id`),
    INDEX `target_org_idx`(`organization_id`),
    INDEX `target_type_idx`(`type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `organization` (
    `id` VARCHAR(36) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `slug` VARCHAR(255) NOT NULL,
    `logo` TEXT NULL,
    `created_at` TIMESTAMP(3) NOT NULL,
    `metadata` TEXT NULL,

    UNIQUE INDEX `organization_slug_uidx`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `policy_escalation_step` (
    `id` VARCHAR(24) NOT NULL,
    `policy_id` VARCHAR(24) NOT NULL,
    `step_number` INTEGER NOT NULL,
    `escalation_target_type` ENUM('team', 'schedule', 'user', 'target') NOT NULL,
    `target_team_id` VARCHAR(24) NULL,
    `target_schedule_id` VARCHAR(24) NULL,
    `target_user_id` VARCHAR(36) NULL,
    `timeout_minutes` INTEGER NOT NULL,
    `notification_tier` ENUM('standard', 'important', 'critical') NOT NULL,
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),
    `updated_at` TIMESTAMP(3) NULL,
    `target_notification_target_id` VARCHAR(24) NULL,
    `target_notif_id` VARCHAR(24) NULL,

    INDEX `policy_escalation_step_target_schedule_id_schedule_id_fk`(`target_schedule_id`),
    INDEX `policy_escalation_step_target_team_id_team_id_fk`(`target_team_id`),
    INDEX `policy_escalation_step_target_user_id_user_id_fk`(`target_user_id`),
    INDEX `step_notif_tgt_fk`(`target_notif_id`),
    INDEX `step_policy_idx`(`policy_id`, `step_number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `schedule` (
    `id` VARCHAR(24) NOT NULL,
    `organization_id` VARCHAR(36) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `timezone` VARCHAR(100) NOT NULL,
    `description` TEXT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),
    `updated_at` TIMESTAMP(3) NULL,

    INDEX `schedule_active_idx`(`is_active`),
    INDEX `schedule_org_idx`(`organization_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `schedule_layer` (
    `id` VARCHAR(24) NOT NULL,
    `schedule_id` VARCHAR(24) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `rotation_type` ENUM('weekly') NOT NULL,
    `rotation_start_date` TIMESTAMP(3) NOT NULL,
    `rotation_length_seconds` INTEGER NOT NULL,
    `handoff_time` VARCHAR(8) NOT NULL,
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),
    `updated_at` TIMESTAMP(3) NULL,

    INDEX `schedule_layer_schedule_idx`(`schedule_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `schedule_layer_team` (
    `id` VARCHAR(24) NOT NULL,
    `layer_id` VARCHAR(24) NOT NULL,
    `team_id` VARCHAR(24) NOT NULL,
    `order_index` INTEGER NOT NULL,
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),

    INDEX `schedule_layer_team_layer_idx`(`layer_id`),
    INDEX `schedule_layer_team_team_idx`(`team_id`),
    UNIQUE INDEX `schedule_layer_team_unique_idx`(`layer_id`, `order_index`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `schedule_override` (
    `id` VARCHAR(24) NOT NULL,
    `schedule_id` VARCHAR(24) NOT NULL,
    `original_team_id` VARCHAR(24) NOT NULL,
    `replacement_team_id` VARCHAR(24) NOT NULL,
    `start_time` TIMESTAMP(3) NOT NULL,
    `end_time` TIMESTAMP(3) NOT NULL,
    `reason` TEXT NULL,
    `requested_by` VARCHAR(36) NOT NULL,
    `approved_by` VARCHAR(36) NULL,
    `override_status` ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),

    INDEX `schedule_override_approved_by_user_id_fk`(`approved_by`),
    INDEX `schedule_override_original_team_id_team_id_fk`(`original_team_id`),
    INDEX `schedule_override_replacement_team_id_team_id_fk`(`replacement_team_id`),
    INDEX `schedule_override_requested_by_user_id_fk`(`requested_by`),
    INDEX `schedule_override_schedule_idx`(`schedule_id`),
    INDEX `schedule_override_status_idx`(`override_status`),
    INDEX `schedule_override_time_range_idx`(`start_time`, `end_time`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `session` (
    `id` VARCHAR(36) NOT NULL,
    `expires_at` TIMESTAMP(3) NOT NULL,
    `token` VARCHAR(255) NOT NULL,
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),
    `updated_at` TIMESTAMP(3) NOT NULL,
    `ip_address` TEXT NULL,
    `user_agent` TEXT NULL,
    `user_id` VARCHAR(36) NOT NULL,
    `active_organization_id` TEXT NULL,

    UNIQUE INDEX `session_token_unique`(`token`),
    INDEX `session_userId_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `subscription` (
    `id` VARCHAR(36) NOT NULL,
    `plan` TEXT NOT NULL,
    `reference_id` TEXT NOT NULL,
    `stripe_customer_id` TEXT NULL,
    `stripe_subscription_id` TEXT NULL,
    `status` TEXT NULL DEFAULT (_utf8mb4\'incomplete\'),
    `period_start` TIMESTAMP(3) NULL,
    `period_end` TIMESTAMP(3) NULL,
    `trial_start` TIMESTAMP(3) NULL,
    `trial_end` TIMESTAMP(3) NULL,
    `cancel_at_period_end` BOOLEAN NULL DEFAULT false,
    `cancel_at` TIMESTAMP(3) NULL,
    `canceled_at` TIMESTAMP(3) NULL,
    `ended_at` TIMESTAMP(3) NULL,
    `seats` INTEGER NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `suppression_window` (
    `id` VARCHAR(24) NOT NULL,
    `organization_id` VARCHAR(36) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `reason` TEXT NULL,
    `start_time` TIMESTAMP(3) NOT NULL,
    `end_time` TIMESTAMP(3) NOT NULL,
    `created_by` VARCHAR(36) NOT NULL,
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),
    `updated_at` TIMESTAMP(3) NULL,

    INDEX `suppression_org_time_idx`(`organization_id`, `start_time`, `end_time`),
    INDEX `suppression_window_created_by_user_id_fk`(`created_by`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `team` (
    `id` VARCHAR(24) NOT NULL,
    `organization_id` VARCHAR(36) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `description` TEXT NULL,
    `is_archived` BOOLEAN NOT NULL DEFAULT false,
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),
    `updated_at` TIMESTAMP(3) NULL,

    INDEX `team_archived_idx`(`is_archived`),
    INDEX `team_org_idx`(`organization_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `team_audit_log` (
    `id` VARCHAR(24) NOT NULL,
    `team_id` VARCHAR(24) NOT NULL,
    `action` VARCHAR(100) NOT NULL,
    `actor_id` VARCHAR(36) NOT NULL,
    `target_user_id` VARCHAR(36) NULL,
    `metadata` TEXT NULL,
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),

    INDEX `audit_created_idx`(`created_at`),
    INDEX `audit_team_idx`(`team_id`),
    INDEX `team_audit_log_actor_id_user_id_fk`(`actor_id`),
    INDEX `team_audit_log_target_user_id_user_id_fk`(`target_user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `team_member` (
    `id` VARCHAR(24) NOT NULL,
    `team_id` VARCHAR(24) NOT NULL,
    `user_id` VARCHAR(36) NOT NULL,
    `role` VARCHAR(50) NOT NULL DEFAULT 'member',
    `added_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),
    `added_by` VARCHAR(36) NOT NULL,

    INDEX `team_member_added_by_user_id_fk`(`added_by`),
    INDEX `team_member_team_idx`(`team_id`),
    INDEX `team_member_user_idx`(`user_id`),
    UNIQUE INDEX `team_member_unique_idx`(`team_id`, `user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user` (
    `id` VARCHAR(36) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `email` VARCHAR(255) NOT NULL,
    `email_verified` BOOLEAN NOT NULL DEFAULT false,
    `image` TEXT NULL,
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),
    `updated_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),
    `stripe_customer_id` TEXT NULL,

    UNIQUE INDEX `user_email_unique`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_notification_preference` (
    `id` VARCHAR(24) NOT NULL,
    `user_id` VARCHAR(36) NOT NULL,
    `organization_id` VARCHAR(36) NOT NULL,
    `standard_channel` ENUM('push', 'whatsapp_message', 'whatsapp_call') NOT NULL DEFAULT 'push',
    `important_channel` ENUM('push', 'whatsapp_message', 'whatsapp_call') NOT NULL DEFAULT 'push',
    `critical_channel` ENUM('push', 'whatsapp_message', 'whatsapp_call') NOT NULL DEFAULT 'push',
    `whatsapp_phone_number` VARCHAR(20) NULL,
    `whatsapp_verified` BOOLEAN NOT NULL DEFAULT false,
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),
    `updated_at` TIMESTAMP(3) NULL,

    INDEX `user_pref_org_idx`(`organization_id`),
    INDEX `user_pref_user_idx`(`user_id`),
    UNIQUE INDEX `user_pref_unique_idx`(`user_id`, `organization_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `verification` (
    `id` VARCHAR(36) NOT NULL,
    `identifier` VARCHAR(255) NOT NULL,
    `value` TEXT NOT NULL,
    `expires_at` TIMESTAMP(3) NOT NULL,
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),
    `updated_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),

    INDEX `verification_identifier_idx`(`identifier`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `whatsapp_verification_codes` (
    `id` VARCHAR(30) NOT NULL,
    `user_id` VARCHAR(36) NOT NULL,
    `organization_id` VARCHAR(36) NOT NULL,
    `phone_number` VARCHAR(20) NOT NULL,
    `code` VARCHAR(6) NOT NULL,
    `expires_at` TIMESTAMP(3) NOT NULL,
    `created_at` TIMESTAMP(3) NOT NULL DEFAULT (now()),

    INDEX `whatsapp_verification_codes_organization_id_organization_id_fk`(`organization_id`),
    INDEX `whatsapp_verification_expires_at_idx`(`expires_at`),
    UNIQUE INDEX `whatsapp_verification_user_org_idx`(`user_id`, `organization_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `account` ADD CONSTRAINT `account_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `acknowledgment_token` ADD CONSTRAINT `acknowledgment_token_alert_id_alert_id_fk` FOREIGN KEY (`alert_id`) REFERENCES `alert`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `alert` ADD CONSTRAINT `alert_acknowledged_by_user_id_fk` FOREIGN KEY (`acknowledged_by`) REFERENCES `user`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `alert` ADD CONSTRAINT `alert_integration_id_integration_id_fk` FOREIGN KEY (`integration_id`) REFERENCES `integration`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `alert` ADD CONSTRAINT `alert_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `alert_audit_log` ADD CONSTRAINT `alert_audit_log_actor_id_user_id_fk` FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `alert_audit_log` ADD CONSTRAINT `alert_audit_log_alert_id_alert_id_fk` FOREIGN KEY (`alert_id`) REFERENCES `alert`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `alert_delivery` ADD CONSTRAINT `alert_delivery_alert_id_alert_id_fk` FOREIGN KEY (`alert_id`) REFERENCES `alert`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `alert_delivery` ADD CONSTRAINT `alert_delivery_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `alert_delivery` ADD CONSTRAINT `alert_delivery_target_id_notification_target_id_fk` FOREIGN KEY (`target_id`) REFERENCES `notification_target`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `alert_escalation` ADD CONSTRAINT `alert_escalation_acknowledged_by_user_id_fk` FOREIGN KEY (`acknowledged_by`) REFERENCES `user`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `alert_escalation` ADD CONSTRAINT `alert_escalation_alert_id_alert_id_fk` FOREIGN KEY (`alert_id`) REFERENCES `alert`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `alert_escalation` ADD CONSTRAINT `alert_escalation_policy_id_notification_policy_id_fk` FOREIGN KEY (`policy_id`) REFERENCES `notification_policy`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `integration` ADD CONSTRAINT `integration_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `invitation` ADD CONSTRAINT `invitation_inviter_id_user_id_fk` FOREIGN KEY (`inviter_id`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `invitation` ADD CONSTRAINT `invitation_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `member` ADD CONSTRAINT `member_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `member` ADD CONSTRAINT `member_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `notification_delivery` ADD CONSTRAINT `notification_delivery_alert_id_alert_id_fk` FOREIGN KEY (`alert_id`) REFERENCES `alert`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `notification_delivery` ADD CONSTRAINT `notification_delivery_escalation_id_alert_escalation_id_fk` FOREIGN KEY (`escalation_id`) REFERENCES `alert_escalation`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `notification_delivery` ADD CONSTRAINT `notification_delivery_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `notification_policy` ADD CONSTRAINT `notification_policy_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `notification_target` ADD CONSTRAINT `notification_target_created_by_id_user_id_fk` FOREIGN KEY (`created_by_id`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `notification_target` ADD CONSTRAINT `notification_target_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `policy_escalation_step` ADD CONSTRAINT `policy_escalation_step_policy_id_notification_policy_id_fk` FOREIGN KEY (`policy_id`) REFERENCES `notification_policy`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `policy_escalation_step` ADD CONSTRAINT `policy_escalation_step_target_schedule_id_schedule_id_fk` FOREIGN KEY (`target_schedule_id`) REFERENCES `schedule`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `policy_escalation_step` ADD CONSTRAINT `policy_escalation_step_target_team_id_team_id_fk` FOREIGN KEY (`target_team_id`) REFERENCES `team`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `policy_escalation_step` ADD CONSTRAINT `policy_escalation_step_target_user_id_user_id_fk` FOREIGN KEY (`target_user_id`) REFERENCES `user`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `policy_escalation_step` ADD CONSTRAINT `step_notif_tgt_fk` FOREIGN KEY (`target_notif_id`) REFERENCES `notification_target`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `schedule` ADD CONSTRAINT `schedule_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `schedule_layer` ADD CONSTRAINT `schedule_layer_schedule_id_schedule_id_fk` FOREIGN KEY (`schedule_id`) REFERENCES `schedule`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `schedule_layer_team` ADD CONSTRAINT `schedule_layer_team_layer_id_schedule_layer_id_fk` FOREIGN KEY (`layer_id`) REFERENCES `schedule_layer`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `schedule_layer_team` ADD CONSTRAINT `schedule_layer_team_team_id_team_id_fk` FOREIGN KEY (`team_id`) REFERENCES `team`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `schedule_override` ADD CONSTRAINT `schedule_override_approved_by_user_id_fk` FOREIGN KEY (`approved_by`) REFERENCES `user`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `schedule_override` ADD CONSTRAINT `schedule_override_original_team_id_team_id_fk` FOREIGN KEY (`original_team_id`) REFERENCES `team`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `schedule_override` ADD CONSTRAINT `schedule_override_replacement_team_id_team_id_fk` FOREIGN KEY (`replacement_team_id`) REFERENCES `team`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `schedule_override` ADD CONSTRAINT `schedule_override_requested_by_user_id_fk` FOREIGN KEY (`requested_by`) REFERENCES `user`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `schedule_override` ADD CONSTRAINT `schedule_override_schedule_id_schedule_id_fk` FOREIGN KEY (`schedule_id`) REFERENCES `schedule`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `session` ADD CONSTRAINT `session_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `suppression_window` ADD CONSTRAINT `suppression_window_created_by_user_id_fk` FOREIGN KEY (`created_by`) REFERENCES `user`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `suppression_window` ADD CONSTRAINT `suppression_window_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `team` ADD CONSTRAINT `team_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `team_audit_log` ADD CONSTRAINT `team_audit_log_actor_id_user_id_fk` FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `team_audit_log` ADD CONSTRAINT `team_audit_log_target_user_id_user_id_fk` FOREIGN KEY (`target_user_id`) REFERENCES `user`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `team_audit_log` ADD CONSTRAINT `team_audit_log_team_id_team_id_fk` FOREIGN KEY (`team_id`) REFERENCES `team`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `team_member` ADD CONSTRAINT `team_member_added_by_user_id_fk` FOREIGN KEY (`added_by`) REFERENCES `user`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `team_member` ADD CONSTRAINT `team_member_team_id_team_id_fk` FOREIGN KEY (`team_id`) REFERENCES `team`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `team_member` ADD CONSTRAINT `team_member_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `user_notification_preference` ADD CONSTRAINT `user_notification_preference_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `user_notification_preference` ADD CONSTRAINT `user_notification_preference_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `whatsapp_verification_codes` ADD CONSTRAINT `whatsapp_verification_codes_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `whatsapp_verification_codes` ADD CONSTRAINT `whatsapp_verification_codes_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

