CREATE TYPE "public"."validation_failure_reason" AS ENUM('technical_error', 'quality_reject', 'awaiting_human');--> statement-breakpoint
ALTER TABLE "validation_steps" ADD COLUMN "failure_reason" "validation_failure_reason";--> statement-breakpoint
ALTER TABLE "validation_steps" ADD COLUMN "failure_message" text;--> statement-breakpoint
CREATE TABLE "validation_step_artifacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"step_id" uuid NOT NULL,
	"artifact_id" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);--> statement-breakpoint
ALTER TABLE "validation_step_artifacts" ADD CONSTRAINT "validation_step_artifacts_step_id_validation_steps_id_fk" FOREIGN KEY ("step_id") REFERENCES "public"."validation_steps"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "validation_step_artifacts" ADD CONSTRAINT "validation_step_artifacts_artifact_id_idea_artifacts_id_fk" FOREIGN KEY ("artifact_id") REFERENCES "public"."idea_artifacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_validation_step_artifacts_step" ON "validation_step_artifacts" USING btree ("step_id");--> statement-breakpoint
CREATE INDEX "idx_validation_step_artifacts_artifact" ON "validation_step_artifacts" USING btree ("artifact_id");
