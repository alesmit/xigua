ALTER TABLE "sentences" ADD COLUMN "source2" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "source_language" text DEFAULT 'en' NOT NULL;--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "target_language" text DEFAULT 'zh' NOT NULL;