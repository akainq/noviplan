CREATE TYPE "public"."validation_go_no_go" AS ENUM('go', 'no_go');--> statement-breakpoint
CREATE TYPE "public"."validation_run_status" AS ENUM('pending', 'running', 'paused', 'completed', 'failed');--> statement-breakpoint
CREATE TYPE "public"."validation_step_status" AS ENUM('pending', 'running', 'awaiting_human', 'reviewing', 'accepted', 'rejected', 'escalated', 'skipped');--> statement-breakpoint
CREATE TYPE "public"."validation_step_type" AS ENUM('human_agent', 'pure_agent');--> statement-breakpoint
CREATE TYPE "public"."validation_verdict" AS ENUM('ACCEPT', 'REVISE', 'REJECT');--> statement-breakpoint
CREATE TABLE "validation_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"step_id" uuid NOT NULL,
	"attempt_number" integer NOT NULL,
	"verdict" "validation_verdict" NOT NULL,
	"score" real NOT NULL,
	"checklist_result" jsonb NOT NULL,
	"issues" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"suggestions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"focus_only" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "validation_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"idea_id" uuid NOT NULL,
	"status" "validation_run_status" DEFAULT 'pending' NOT NULL,
	"triggered_by" uuid NOT NULL,
	"summary_artifact_id" uuid,
	"go_no_go_decision" "validation_go_no_go",
	"decision_note" text,
	"decided_by" uuid,
	"decided_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "validation_steps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"step_number" integer NOT NULL,
	"step_tag" varchar(50) NOT NULL,
	"step_type" "validation_step_type" NOT NULL,
	"status" "validation_step_status" DEFAULT 'pending' NOT NULL,
	"depends_on" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"artifact_id" uuid,
	"retry_count" integer DEFAULT 0 NOT NULL,
	"max_retries" integer DEFAULT 2 NOT NULL,
	"human_review_deadline" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "validation_reviews" ADD CONSTRAINT "validation_reviews_step_id_validation_steps_id_fk" FOREIGN KEY ("step_id") REFERENCES "public"."validation_steps"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "validation_runs" ADD CONSTRAINT "validation_runs_idea_id_ideas_id_fk" FOREIGN KEY ("idea_id") REFERENCES "public"."ideas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "validation_runs" ADD CONSTRAINT "validation_runs_triggered_by_users_id_fk" FOREIGN KEY ("triggered_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "validation_runs" ADD CONSTRAINT "validation_runs_summary_artifact_id_idea_artifacts_id_fk" FOREIGN KEY ("summary_artifact_id") REFERENCES "public"."idea_artifacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "validation_runs" ADD CONSTRAINT "validation_runs_decided_by_users_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "validation_steps" ADD CONSTRAINT "validation_steps_run_id_validation_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."validation_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "validation_steps" ADD CONSTRAINT "validation_steps_artifact_id_idea_artifacts_id_fk" FOREIGN KEY ("artifact_id") REFERENCES "public"."idea_artifacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_validation_reviews_step" ON "validation_reviews" USING btree ("step_id");--> statement-breakpoint
CREATE INDEX "idx_validation_runs_idea" ON "validation_runs" USING btree ("idea_id");--> statement-breakpoint
CREATE INDEX "idx_validation_steps_run" ON "validation_steps" USING btree ("run_id");