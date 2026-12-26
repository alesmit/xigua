CREATE TABLE "cards" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "cards_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"uuid" uuid DEFAULT gen_random_uuid() NOT NULL,
	"sentence_id" integer NOT NULL,
	"direction" text NOT NULL,
	"box" integer NOT NULL,
	"due_on" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cards_uuid_unique" UNIQUE("uuid"),
	CONSTRAINT "cards_sentence_id_direction_key" UNIQUE("sentence_id","direction"),
	CONSTRAINT "cards_direction_check" CHECK ("cards"."direction" in ('source_to_target', 'target_to_source')),
	CONSTRAINT "cards_box_check" CHECK ("cards"."box" between 1 and 5)
);
--> statement-breakpoint
ALTER TABLE "cards" ADD CONSTRAINT "cards_sentence_id_sentences_id_fk" FOREIGN KEY ("sentence_id") REFERENCES "public"."sentences"("id") ON DELETE cascade ON UPDATE no action;