CREATE TYPE "public"."agent_llm_provider" AS ENUM('anthropic', 'google');--> statement-breakpoint
ALTER TABLE "agent_configs" ADD COLUMN "llm_provider" "agent_llm_provider" DEFAULT 'anthropic' NOT NULL;--> statement-breakpoint
ALTER TABLE "agent_configs" ADD COLUMN "llm_model" varchar(120);
