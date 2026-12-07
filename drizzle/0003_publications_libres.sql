DROP INDEX "posts_user_day_unique";--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "kind" text DEFAULT 'jour' NOT NULL;--> statement-breakpoint
CREATE INDEX "posts_user_day_idx" ON "posts" USING btree ("user_id","day");--> statement-breakpoint
CREATE UNIQUE INDEX "posts_user_day_unique" ON "posts" USING btree ("user_id","day") WHERE kind = 'jour';