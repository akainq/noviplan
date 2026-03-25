CREATE TABLE "workspace_env_vars" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"key" text NOT NULL,
	"value" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "workspace_env_vars" ADD CONSTRAINT "workspace_env_vars_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "idx_workspace_env_vars_workspace" ON "workspace_env_vars" USING btree ("workspace_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "workspace_env_vars_workspace_key_unique" ON "workspace_env_vars" USING btree ("workspace_id","key");
