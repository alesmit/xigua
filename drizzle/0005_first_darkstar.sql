-- Hand-added: a row holding a value from before the list was fixed would
-- make the constraint below fail and block the deploy.
UPDATE "sets" SET "audio_status" = 'none' WHERE "audio_status" NOT IN ('none', 'generating', 'ready', 'failed');--> statement-breakpoint
ALTER TABLE "sets" ADD CONSTRAINT "sets_audio_status_check" CHECK ("sets"."audio_status" in ('none', 'generating', 'ready', 'failed'));