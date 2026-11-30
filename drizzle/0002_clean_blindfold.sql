CREATE TABLE "sentences" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sentences_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"uuid" uuid DEFAULT gen_random_uuid() NOT NULL,
	"set_id" integer NOT NULL,
	"position" integer NOT NULL,
	"source" text DEFAULT '' NOT NULL,
	"target" text DEFAULT '' NOT NULL,
	"target2" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" integer,
	"updated_by" integer,
	CONSTRAINT "sentences_uuid_unique" UNIQUE("uuid")
);
--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "ms_pause_long" integer DEFAULT 3000 NOT NULL;--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "ms_pause_short" integer DEFAULT 1000 NOT NULL;--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "source_voice_actor" text DEFAULT 'azure:en-US-JennyNeural' NOT NULL;--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "source_voice_speed" numeric(3, 2) DEFAULT '1.00' NOT NULL;--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "source_voice_style" text;--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "target_voice_1_actor" text DEFAULT 'azure:zh-CN-XiaoxiaoNeural' NOT NULL;--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "target_voice_1_speed" numeric(3, 2) DEFAULT '1.00' NOT NULL;--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "target_voice_1_style" text;--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "target_voice_2_actor" text;--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "target_voice_2_speed" numeric(3, 2);--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "target_voice_2_style" text;--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "target_voice_3_actor" text;--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "target_voice_3_speed" numeric(3, 2);--> statement-breakpoint
ALTER TABLE "sets" ADD COLUMN "target_voice_3_style" text;--> statement-breakpoint
ALTER TABLE "sentences" ADD CONSTRAINT "sentences_set_id_sets_id_fk" FOREIGN KEY ("set_id") REFERENCES "public"."sets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sentences" ADD CONSTRAINT "sentences_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sentences" ADD CONSTRAINT "sentences_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sentences_set_id_position_idx" ON "sentences" USING btree ("set_id","position");