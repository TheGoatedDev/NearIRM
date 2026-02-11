CREATE TABLE `alert_audit_log` (
	`id` varchar(24) NOT NULL,
	`alert_id` varchar(24) NOT NULL,
	`action` varchar(100) NOT NULL,
	`actor_id` varchar(36),
	`metadata` text,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `alert_audit_log_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `alert` (
	`id` varchar(24) NOT NULL,
	`organization_id` varchar(36) NOT NULL,
	`integration_id` varchar(24) NOT NULL,
	`incident_key` varchar(64) NOT NULL,
	`alertname` varchar(255) NOT NULL,
	`alert_severity` enum('critical','high','medium','low','info') NOT NULL,
	`alert_state` enum('firing','acknowledged','resolved') NOT NULL DEFAULT 'firing',
	`labels` json NOT NULL,
	`annotations` json,
	`source` varchar(50) NOT NULL,
	`raw_payload` json,
	`occurrence_count` int NOT NULL DEFAULT 1,
	`first_seen_at` timestamp(3) NOT NULL DEFAULT (now()),
	`last_seen_at` timestamp(3) NOT NULL DEFAULT (now()),
	`acknowledged_at` timestamp(3),
	`acknowledged_by` varchar(36),
	`resolved_at` timestamp(3),
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3),
	CONSTRAINT `alert_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `account` (
	`id` varchar(36) NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` timestamp(3),
	`refresh_token_expires_at` timestamp(3),
	`scope` text,
	`password` text,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3) NOT NULL,
	CONSTRAINT `account_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `invitation` (
	`id` varchar(36) NOT NULL,
	`organization_id` varchar(36) NOT NULL,
	`email` varchar(255) NOT NULL,
	`role` varchar(255),
	`status` varchar(255) NOT NULL DEFAULT 'pending',
	`expires_at` timestamp(3) NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`inviter_id` varchar(36) NOT NULL,
	CONSTRAINT `invitation_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `member` (
	`id` varchar(36) NOT NULL,
	`organization_id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`role` varchar(255) NOT NULL DEFAULT 'member',
	`created_at` timestamp(3) NOT NULL,
	CONSTRAINT `member_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `organization` (
	`id` varchar(36) NOT NULL,
	`name` varchar(255) NOT NULL,
	`slug` varchar(255) NOT NULL,
	`logo` text,
	`created_at` timestamp(3) NOT NULL,
	`metadata` text,
	CONSTRAINT `organization_id` PRIMARY KEY(`id`),
	CONSTRAINT `organization_slug_unique` UNIQUE(`slug`),
	CONSTRAINT `organization_slug_uidx` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `session` (
	`id` varchar(36) NOT NULL,
	`expires_at` timestamp(3) NOT NULL,
	`token` varchar(255) NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3) NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`user_id` varchar(36) NOT NULL,
	`active_organization_id` text,
	CONSTRAINT `session_id` PRIMARY KEY(`id`),
	CONSTRAINT `session_token_unique` UNIQUE(`token`)
);
--> statement-breakpoint
CREATE TABLE `subscription` (
	`id` varchar(36) NOT NULL,
	`plan` text NOT NULL,
	`reference_id` text NOT NULL,
	`stripe_customer_id` text,
	`stripe_subscription_id` text,
	`status` text DEFAULT ('incomplete'),
	`period_start` timestamp(3),
	`period_end` timestamp(3),
	`trial_start` timestamp(3),
	`trial_end` timestamp(3),
	`cancel_at_period_end` boolean DEFAULT false,
	`cancel_at` timestamp(3),
	`canceled_at` timestamp(3),
	`ended_at` timestamp(3),
	`seats` int,
	CONSTRAINT `subscription_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `user` (
	`id` varchar(36) NOT NULL,
	`name` varchar(255) NOT NULL,
	`email` varchar(255) NOT NULL,
	`email_verified` boolean NOT NULL DEFAULT false,
	`image` text,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()),
	`stripe_customer_id` text,
	CONSTRAINT `user_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `verification` (
	`id` varchar(36) NOT NULL,
	`identifier` varchar(255) NOT NULL,
	`value` text NOT NULL,
	`expires_at` timestamp(3) NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `verification_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `integration` (
	`id` varchar(24) NOT NULL,
	`organization_id` varchar(36) NOT NULL,
	`name` varchar(255) NOT NULL,
	`integration_type` enum('grafana','generic') NOT NULL,
	`api_key_hash` varchar(64) NOT NULL,
	`api_key_prefix` varchar(8) NOT NULL,
	`is_enabled` boolean NOT NULL DEFAULT true,
	`severity_mapping` json,
	`dedup_window_hours` int NOT NULL DEFAULT 24,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3),
	CONSTRAINT `integration_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `alert_delivery` (
	`id` varchar(24) NOT NULL,
	`organization_id` varchar(24) NOT NULL,
	`alert_id` varchar(24) NOT NULL,
	`target_id` varchar(24) NOT NULL,
	`status` enum('pending','sent','failed') NOT NULL,
	`error` text,
	`sent_at` timestamp,
	`created_at` timestamp NOT NULL,
	CONSTRAINT `alert_delivery_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notification_delivery` (
	`id` varchar(24) NOT NULL,
	`alert_id` varchar(24) NOT NULL,
	`escalation_id` varchar(24),
	`user_id` varchar(36) NOT NULL,
	`channel` varchar(20) NOT NULL,
	`destination` varchar(255) NOT NULL,
	`tier` varchar(20) NOT NULL,
	`delivery_status` enum('pending','sending','sent','delivered','read','failed') NOT NULL,
	`sent_at` timestamp(3),
	`delivered_at` timestamp(3),
	`read_at` timestamp(3),
	`provider_message_id` varchar(255),
	`error` text,
	`attempt_number` int NOT NULL DEFAULT 1,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3),
	CONSTRAINT `notification_delivery_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notification_target` (
	`id` varchar(24) NOT NULL,
	`organization_id` varchar(24) NOT NULL,
	`name` varchar(128) NOT NULL,
	`type` enum('email','webpush','slack','webhook') NOT NULL,
	`config` json NOT NULL,
	`enabled` boolean NOT NULL,
	`created_by_id` varchar(24) NOT NULL,
	`created_at` timestamp NOT NULL,
	CONSTRAINT `notification_target_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `alert_escalation` (
	`id` varchar(24) NOT NULL,
	`alert_id` varchar(24) NOT NULL,
	`policy_id` varchar(24),
	`current_step_number` int NOT NULL,
	`escalation_status` enum('active','acknowledged','exhausted','suppressed') NOT NULL,
	`started_at` timestamp(3) NOT NULL,
	`last_escalated_at` timestamp(3),
	`acknowledged_at` timestamp(3),
	`acknowledged_by` varchar(36),
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3),
	CONSTRAINT `alert_escalation_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notification_policy` (
	`id` varchar(24) NOT NULL,
	`organization_id` varchar(36) NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`position` int NOT NULL,
	`is_active` boolean NOT NULL DEFAULT true,
	`is_default` boolean NOT NULL DEFAULT false,
	`matching_rules` json NOT NULL,
	`auto_resolve_timeout_minutes` int,
	`re_ack_behavior` enum('clear_on_fire','keep_acknowledged') NOT NULL DEFAULT 'keep_acknowledged',
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3),
	CONSTRAINT `notification_policy_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `policy_escalation_step` (
	`id` varchar(24) NOT NULL,
	`policy_id` varchar(24) NOT NULL,
	`step_number` int NOT NULL,
	`escalation_target_type` enum('team','schedule','user') NOT NULL,
	`target_team_id` varchar(24),
	`target_schedule_id` varchar(24),
	`target_user_id` varchar(36),
	`timeout_minutes` int NOT NULL,
	`notification_tier` enum('standard','important','critical') NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3),
	CONSTRAINT `policy_escalation_step_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `suppression_window` (
	`id` varchar(24) NOT NULL,
	`organization_id` varchar(36) NOT NULL,
	`name` varchar(255) NOT NULL,
	`reason` text,
	`start_time` timestamp(3) NOT NULL,
	`end_time` timestamp(3) NOT NULL,
	`created_by` varchar(36) NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3),
	CONSTRAINT `suppression_window_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `user_notification_preference` (
	`id` varchar(24) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`organization_id` varchar(36) NOT NULL,
	`standard_channel` enum('push','whatsapp_message','whatsapp_call') NOT NULL DEFAULT 'push',
	`important_channel` enum('push','whatsapp_message','whatsapp_call') NOT NULL DEFAULT 'push',
	`critical_channel` enum('push','whatsapp_message','whatsapp_call') NOT NULL DEFAULT 'push',
	`whatsapp_phone_number` varchar(20),
	`whatsapp_verified` boolean NOT NULL DEFAULT false,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3),
	CONSTRAINT `user_notification_preference_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_pref_unique_idx` UNIQUE(`user_id`,`organization_id`)
);
--> statement-breakpoint
CREATE TABLE `whatsapp_verification_codes` (
	`id` varchar(30) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`organization_id` varchar(36) NOT NULL,
	`phone_number` varchar(20) NOT NULL,
	`code` varchar(6) NOT NULL,
	`expires_at` timestamp(3) NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `whatsapp_verification_codes_id` PRIMARY KEY(`id`),
	CONSTRAINT `whatsapp_verification_user_org_idx` UNIQUE(`user_id`,`organization_id`)
);
--> statement-breakpoint
CREATE TABLE `schedule_layer_team` (
	`id` varchar(24) NOT NULL,
	`layer_id` varchar(24) NOT NULL,
	`team_id` varchar(24) NOT NULL,
	`order_index` int NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `schedule_layer_team_id` PRIMARY KEY(`id`),
	CONSTRAINT `schedule_layer_team_unique_idx` UNIQUE(`layer_id`,`order_index`)
);
--> statement-breakpoint
CREATE TABLE `schedule_layer` (
	`id` varchar(24) NOT NULL,
	`schedule_id` varchar(24) NOT NULL,
	`name` varchar(255) NOT NULL,
	`rotation_type` enum('weekly') NOT NULL,
	`rotation_start_date` timestamp(3) NOT NULL,
	`rotation_length_seconds` int NOT NULL,
	`handoff_time` varchar(8) NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3),
	CONSTRAINT `schedule_layer_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `schedule_override` (
	`id` varchar(24) NOT NULL,
	`schedule_id` varchar(24) NOT NULL,
	`original_team_id` varchar(24) NOT NULL,
	`replacement_team_id` varchar(24) NOT NULL,
	`start_time` timestamp(3) NOT NULL,
	`end_time` timestamp(3) NOT NULL,
	`reason` text,
	`requested_by` varchar(36) NOT NULL,
	`approved_by` varchar(36),
	`override_status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `schedule_override_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `schedule` (
	`id` varchar(24) NOT NULL,
	`organization_id` varchar(36) NOT NULL,
	`name` varchar(255) NOT NULL,
	`timezone` varchar(100) NOT NULL,
	`description` text,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3),
	CONSTRAINT `schedule_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `team_audit_log` (
	`id` varchar(24) NOT NULL,
	`team_id` varchar(24) NOT NULL,
	`action` varchar(100) NOT NULL,
	`actor_id` varchar(36) NOT NULL,
	`target_user_id` varchar(36),
	`metadata` text,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `team_audit_log_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `team_member` (
	`id` varchar(24) NOT NULL,
	`team_id` varchar(24) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`role` varchar(50) NOT NULL DEFAULT 'member',
	`added_at` timestamp(3) NOT NULL DEFAULT (now()),
	`added_by` varchar(36) NOT NULL,
	CONSTRAINT `team_member_id` PRIMARY KEY(`id`),
	CONSTRAINT `team_member_unique_idx` UNIQUE(`team_id`,`user_id`)
);
--> statement-breakpoint
CREATE TABLE `team` (
	`id` varchar(24) NOT NULL,
	`organization_id` varchar(36) NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`is_archived` boolean NOT NULL DEFAULT false,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	`updated_at` timestamp(3),
	CONSTRAINT `team_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `acknowledgment_token` (
	`id` varchar(24) NOT NULL,
	`alert_id` varchar(24) NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`expires_at` timestamp(3) NOT NULL,
	`used_at` timestamp(3),
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `acknowledgment_token_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `alert_audit_log` ADD CONSTRAINT `alert_audit_log_alert_id_alert_id_fk` FOREIGN KEY (`alert_id`) REFERENCES `alert`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `alert_audit_log` ADD CONSTRAINT `alert_audit_log_actor_id_user_id_fk` FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `alert` ADD CONSTRAINT `alert_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `alert` ADD CONSTRAINT `alert_integration_id_integration_id_fk` FOREIGN KEY (`integration_id`) REFERENCES `integration`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `alert` ADD CONSTRAINT `alert_acknowledged_by_user_id_fk` FOREIGN KEY (`acknowledged_by`) REFERENCES `user`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `account` ADD CONSTRAINT `account_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `invitation` ADD CONSTRAINT `invitation_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `invitation` ADD CONSTRAINT `invitation_inviter_id_user_id_fk` FOREIGN KEY (`inviter_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `member` ADD CONSTRAINT `member_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `member` ADD CONSTRAINT `member_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `session` ADD CONSTRAINT `session_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `integration` ADD CONSTRAINT `integration_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `alert_delivery` ADD CONSTRAINT `alert_delivery_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `alert_delivery` ADD CONSTRAINT `alert_delivery_alert_id_alert_id_fk` FOREIGN KEY (`alert_id`) REFERENCES `alert`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `alert_delivery` ADD CONSTRAINT `alert_delivery_target_id_notification_target_id_fk` FOREIGN KEY (`target_id`) REFERENCES `notification_target`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notification_delivery` ADD CONSTRAINT `notification_delivery_alert_id_alert_id_fk` FOREIGN KEY (`alert_id`) REFERENCES `alert`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notification_delivery` ADD CONSTRAINT `notification_delivery_escalation_id_alert_escalation_id_fk` FOREIGN KEY (`escalation_id`) REFERENCES `alert_escalation`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notification_delivery` ADD CONSTRAINT `notification_delivery_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notification_target` ADD CONSTRAINT `notification_target_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notification_target` ADD CONSTRAINT `notification_target_created_by_id_user_id_fk` FOREIGN KEY (`created_by_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `alert_escalation` ADD CONSTRAINT `alert_escalation_alert_id_alert_id_fk` FOREIGN KEY (`alert_id`) REFERENCES `alert`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `alert_escalation` ADD CONSTRAINT `alert_escalation_policy_id_notification_policy_id_fk` FOREIGN KEY (`policy_id`) REFERENCES `notification_policy`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `alert_escalation` ADD CONSTRAINT `alert_escalation_acknowledged_by_user_id_fk` FOREIGN KEY (`acknowledged_by`) REFERENCES `user`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notification_policy` ADD CONSTRAINT `notification_policy_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `policy_escalation_step` ADD CONSTRAINT `policy_escalation_step_policy_id_notification_policy_id_fk` FOREIGN KEY (`policy_id`) REFERENCES `notification_policy`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `policy_escalation_step` ADD CONSTRAINT `policy_escalation_step_target_team_id_team_id_fk` FOREIGN KEY (`target_team_id`) REFERENCES `team`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `policy_escalation_step` ADD CONSTRAINT `policy_escalation_step_target_schedule_id_schedule_id_fk` FOREIGN KEY (`target_schedule_id`) REFERENCES `schedule`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `policy_escalation_step` ADD CONSTRAINT `policy_escalation_step_target_user_id_user_id_fk` FOREIGN KEY (`target_user_id`) REFERENCES `user`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `suppression_window` ADD CONSTRAINT `suppression_window_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `suppression_window` ADD CONSTRAINT `suppression_window_created_by_user_id_fk` FOREIGN KEY (`created_by`) REFERENCES `user`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `user_notification_preference` ADD CONSTRAINT `user_notification_preference_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `user_notification_preference` ADD CONSTRAINT `user_notification_preference_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `whatsapp_verification_codes` ADD CONSTRAINT `whatsapp_verification_codes_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `whatsapp_verification_codes` ADD CONSTRAINT `whatsapp_verification_codes_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `schedule_layer_team` ADD CONSTRAINT `schedule_layer_team_layer_id_schedule_layer_id_fk` FOREIGN KEY (`layer_id`) REFERENCES `schedule_layer`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `schedule_layer_team` ADD CONSTRAINT `schedule_layer_team_team_id_team_id_fk` FOREIGN KEY (`team_id`) REFERENCES `team`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `schedule_layer` ADD CONSTRAINT `schedule_layer_schedule_id_schedule_id_fk` FOREIGN KEY (`schedule_id`) REFERENCES `schedule`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `schedule_override` ADD CONSTRAINT `schedule_override_schedule_id_schedule_id_fk` FOREIGN KEY (`schedule_id`) REFERENCES `schedule`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `schedule_override` ADD CONSTRAINT `schedule_override_original_team_id_team_id_fk` FOREIGN KEY (`original_team_id`) REFERENCES `team`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `schedule_override` ADD CONSTRAINT `schedule_override_replacement_team_id_team_id_fk` FOREIGN KEY (`replacement_team_id`) REFERENCES `team`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `schedule_override` ADD CONSTRAINT `schedule_override_requested_by_user_id_fk` FOREIGN KEY (`requested_by`) REFERENCES `user`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `schedule_override` ADD CONSTRAINT `schedule_override_approved_by_user_id_fk` FOREIGN KEY (`approved_by`) REFERENCES `user`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `schedule` ADD CONSTRAINT `schedule_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `team_audit_log` ADD CONSTRAINT `team_audit_log_team_id_team_id_fk` FOREIGN KEY (`team_id`) REFERENCES `team`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `team_audit_log` ADD CONSTRAINT `team_audit_log_actor_id_user_id_fk` FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `team_audit_log` ADD CONSTRAINT `team_audit_log_target_user_id_user_id_fk` FOREIGN KEY (`target_user_id`) REFERENCES `user`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `team_member` ADD CONSTRAINT `team_member_team_id_team_id_fk` FOREIGN KEY (`team_id`) REFERENCES `team`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `team_member` ADD CONSTRAINT `team_member_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `team_member` ADD CONSTRAINT `team_member_added_by_user_id_fk` FOREIGN KEY (`added_by`) REFERENCES `user`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `team` ADD CONSTRAINT `team_organization_id_organization_id_fk` FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `acknowledgment_token` ADD CONSTRAINT `acknowledgment_token_alert_id_alert_id_fk` FOREIGN KEY (`alert_id`) REFERENCES `alert`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `alert_audit_alert_idx` ON `alert_audit_log` (`alert_id`);--> statement-breakpoint
CREATE INDEX `alert_audit_created_idx` ON `alert_audit_log` (`created_at`);--> statement-breakpoint
CREATE INDEX `alert_org_idx` ON `alert` (`organization_id`);--> statement-breakpoint
CREATE INDEX `alert_severity_idx` ON `alert` (`alert_severity`);--> statement-breakpoint
CREATE INDEX `alert_integration_idx` ON `alert` (`integration_id`);--> statement-breakpoint
CREATE INDEX `alert_incident_key_idx` ON `alert` (`incident_key`);--> statement-breakpoint
CREATE INDEX `alert_state_idx` ON `alert` (`alert_state`);--> statement-breakpoint
CREATE INDEX `alert_last_seen_idx` ON `alert` (`last_seen_at`);--> statement-breakpoint
CREATE INDEX `account_userId_idx` ON `account` (`user_id`);--> statement-breakpoint
CREATE INDEX `invitation_organizationId_idx` ON `invitation` (`organization_id`);--> statement-breakpoint
CREATE INDEX `invitation_email_idx` ON `invitation` (`email`);--> statement-breakpoint
CREATE INDEX `member_organizationId_idx` ON `member` (`organization_id`);--> statement-breakpoint
CREATE INDEX `member_userId_idx` ON `member` (`user_id`);--> statement-breakpoint
CREATE INDEX `session_userId_idx` ON `session` (`user_id`);--> statement-breakpoint
CREATE INDEX `verification_identifier_idx` ON `verification` (`identifier`);--> statement-breakpoint
CREATE INDEX `integration_org_idx` ON `integration` (`organization_id`);--> statement-breakpoint
CREATE INDEX `integration_type_idx` ON `integration` (`integration_type`);--> statement-breakpoint
CREATE INDEX `integration_enabled_idx` ON `integration` (`is_enabled`);--> statement-breakpoint
CREATE INDEX `delivery_org_idx` ON `alert_delivery` (`organization_id`);--> statement-breakpoint
CREATE INDEX `delivery_alert_idx` ON `alert_delivery` (`alert_id`);--> statement-breakpoint
CREATE INDEX `notification_delivery_alert_user_idx` ON `notification_delivery` (`alert_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `notification_delivery_provider_msg_idx` ON `notification_delivery` (`provider_message_id`);--> statement-breakpoint
CREATE INDEX `notification_delivery_status_idx` ON `notification_delivery` (`delivery_status`);--> statement-breakpoint
CREATE INDEX `target_org_idx` ON `notification_target` (`organization_id`);--> statement-breakpoint
CREATE INDEX `target_type_idx` ON `notification_target` (`type`);--> statement-breakpoint
CREATE INDEX `escalation_alert_idx` ON `alert_escalation` (`alert_id`);--> statement-breakpoint
CREATE INDEX `escalation_status_idx` ON `alert_escalation` (`escalation_status`);--> statement-breakpoint
CREATE INDEX `escalation_policy_idx` ON `alert_escalation` (`policy_id`);--> statement-breakpoint
CREATE INDEX `policy_org_position_idx` ON `notification_policy` (`organization_id`,`position`);--> statement-breakpoint
CREATE INDEX `policy_active_idx` ON `notification_policy` (`is_active`);--> statement-breakpoint
CREATE INDEX `policy_default_idx` ON `notification_policy` (`organization_id`,`is_default`);--> statement-breakpoint
CREATE INDEX `step_policy_idx` ON `policy_escalation_step` (`policy_id`,`step_number`);--> statement-breakpoint
CREATE INDEX `suppression_org_time_idx` ON `suppression_window` (`organization_id`,`start_time`,`end_time`);--> statement-breakpoint
CREATE INDEX `user_pref_user_idx` ON `user_notification_preference` (`user_id`);--> statement-breakpoint
CREATE INDEX `user_pref_org_idx` ON `user_notification_preference` (`organization_id`);--> statement-breakpoint
CREATE INDEX `whatsapp_verification_expires_at_idx` ON `whatsapp_verification_codes` (`expires_at`);--> statement-breakpoint
CREATE INDEX `schedule_layer_team_layer_idx` ON `schedule_layer_team` (`layer_id`);--> statement-breakpoint
CREATE INDEX `schedule_layer_team_team_idx` ON `schedule_layer_team` (`team_id`);--> statement-breakpoint
CREATE INDEX `schedule_layer_schedule_idx` ON `schedule_layer` (`schedule_id`);--> statement-breakpoint
CREATE INDEX `schedule_override_schedule_idx` ON `schedule_override` (`schedule_id`);--> statement-breakpoint
CREATE INDEX `schedule_override_status_idx` ON `schedule_override` (`override_status`);--> statement-breakpoint
CREATE INDEX `schedule_override_time_range_idx` ON `schedule_override` (`start_time`,`end_time`);--> statement-breakpoint
CREATE INDEX `schedule_org_idx` ON `schedule` (`organization_id`);--> statement-breakpoint
CREATE INDEX `schedule_active_idx` ON `schedule` (`is_active`);--> statement-breakpoint
CREATE INDEX `audit_team_idx` ON `team_audit_log` (`team_id`);--> statement-breakpoint
CREATE INDEX `audit_created_idx` ON `team_audit_log` (`created_at`);--> statement-breakpoint
CREATE INDEX `team_member_team_idx` ON `team_member` (`team_id`);--> statement-breakpoint
CREATE INDEX `team_member_user_idx` ON `team_member` (`user_id`);--> statement-breakpoint
CREATE INDEX `team_org_idx` ON `team` (`organization_id`);--> statement-breakpoint
CREATE INDEX `team_archived_idx` ON `team` (`is_archived`);--> statement-breakpoint
CREATE INDEX `ack_token_alert_idx` ON `acknowledgment_token` (`alert_id`);--> statement-breakpoint
CREATE INDEX `ack_token_expires_idx` ON `acknowledgment_token` (`expires_at`);