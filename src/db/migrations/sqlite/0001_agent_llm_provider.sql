ALTER TABLE `agent_configs` ADD `llm_provider` text DEFAULT 'anthropic' NOT NULL;
--> statement-breakpoint
ALTER TABLE `agent_configs` ADD `llm_model` text;
