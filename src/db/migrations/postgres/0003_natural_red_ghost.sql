ALTER TABLE "tasks" ADD COLUMN "executor_type" varchar(10) DEFAULT 'human';--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "agent_skill_id" varchar(100);--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "agent_status" varchar(20);--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "agent_result" text;--> statement-breakpoint
ALTER TABLE "idea_tasks" ADD COLUMN "target_artifact_id" uuid;--> statement-breakpoint
ALTER TABLE "idea_tasks" ADD CONSTRAINT "idea_tasks_target_artifact_id_idea_artifacts_id_fk" FOREIGN KEY ("target_artifact_id") REFERENCES "public"."idea_artifacts"("id") ON DELETE set null ON UPDATE no action;