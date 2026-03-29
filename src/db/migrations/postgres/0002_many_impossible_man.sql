CREATE TYPE "public"."agent_source_type" AS ENUM('builtin', 'github', 'acp');--> statement-breakpoint
CREATE TABLE "agent_configs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"source_type" "agent_source_type" NOT NULL,
	"skill_id" varchar(100),
	"system_prompt" text,
	"functions" jsonb,
	"enabled" boolean DEFAULT true NOT NULL,
	"github_repo" varchar(500),
	"github_branch" varchar(100),
	"github_path" varchar(500),
	"acp_endpoint" varchar(1000),
	"acp_agent_name" varchar(100),
	"acp_token" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "agent_configs" ADD CONSTRAINT "agent_configs_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_agent_configs_workspace" ON "agent_configs" USING btree ("workspace_id");