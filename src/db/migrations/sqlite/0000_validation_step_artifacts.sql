ALTER TABLE `validation_steps` ADD `failure_reason` text;
--> statement-breakpoint
ALTER TABLE `validation_steps` ADD `failure_message` text;
--> statement-breakpoint
CREATE TABLE `validation_step_artifacts` (
	`id` text PRIMARY KEY NOT NULL,
	`step_id` text NOT NULL,
	`artifact_id` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`step_id`) REFERENCES `validation_steps`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`artifact_id`) REFERENCES `idea_artifacts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_validation_step_artifacts_step` ON `validation_step_artifacts` (`step_id`);
--> statement-breakpoint
CREATE INDEX `idx_validation_step_artifacts_artifact` ON `validation_step_artifacts` (`artifact_id`);
