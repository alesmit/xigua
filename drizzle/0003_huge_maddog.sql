CREATE TABLE "audio_clips" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "audio_clips_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"uuid" uuid DEFAULT gen_random_uuid() NOT NULL,
	"hash" text NOT NULL,
	"voice_actor" text NOT NULL,
	"characters" integer NOT NULL,
	"duration_ms" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "audio_clips_uuid_unique" UNIQUE("uuid"),
	CONSTRAINT "audio_clips_hash_unique" UNIQUE("hash")
);
--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "audio_status" text DEFAULT 'none' NOT NULL;--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "audio_fingerprint" text;--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "audio_progress_done" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "audio_progress_total" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "audio_progress_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "audio_generated_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "audio_error" text;