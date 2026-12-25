CREATE TABLE "translation_memory" (
	"hash" text PRIMARY KEY NOT NULL,
	"target" jsonb NOT NULL,
	"by_hand" boolean DEFAULT false NOT NULL,
	"used_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "article" ADD COLUMN "translation" text;--> statement-breakpoint
ALTER TABLE "article" ADD COLUMN "translation_note" text;--> statement-breakpoint
ALTER TABLE "article" ADD COLUMN "translation_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "article_translation" ADD COLUMN "auto" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "article_translation" ADD COLUMN "source" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "alt_en" text DEFAULT '' NOT NULL;