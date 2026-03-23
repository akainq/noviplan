CREATE TYPE "public"."project_artifact_source" AS ENUM('idea_artifact', 'idea_comment', 'agent_result', 'manual', 'task_result');--> statement-breakpoint
CREATE TABLE "project_artifacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"title" varchar(500) NOT NULL,
	"content" text NOT NULL,
	"artifact_type" "artifact_type" DEFAULT 'other',
	"source_type" "project_artifact_source" DEFAULT 'manual',
	"source_id" uuid,
	"author_type" "author_type" DEFAULT 'human',
	"author_id" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "project_artifacts" ADD CONSTRAINT "project_artifacts_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_artifacts" ADD CONSTRAINT "project_artifacts_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_project_artifacts_project" ON "project_artifacts" USING btree ("project_id");