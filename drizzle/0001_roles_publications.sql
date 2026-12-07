-- Rôles : table à part, reliée à users.role_id
CREATE TABLE "roles" (
	"id" smallint PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"nom" text NOT NULL,
	"description" text
);
--> statement-breakpoint
CREATE UNIQUE INDEX "roles_code_unique" ON "roles" USING btree ("code");--> statement-breakpoint
INSERT INTO "roles" ("id", "code", "nom", "description") VALUES
	(1, 'membre', 'Membre', 'Publie sa photo du jour et voit celles des autres'),
	(2, 'admin', 'Administrateur', 'Gère les membres et les publications'),
	(3, 'super_admin', 'Super administrateur', 'Nomme et retire les administrateurs');--> statement-breakpoint

-- users.role (texte) devient users.role_id ; les comptes existants gardent leur rôle
ALTER TABLE "users" ADD COLUMN "role_id" smallint DEFAULT 1 NOT NULL;--> statement-breakpoint
UPDATE "users" SET "role_id" = CASE "role" WHEN 'super_admin' THEN 3 WHEN 'admin' THEN 2 ELSE 1 END;--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "role";--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "users_role_idx" ON "users" USING btree ("role_id");--> statement-breakpoint

-- Publications (une par membre et par jour) et leurs photos
CREATE TABLE "posts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"day" date NOT NULL,
	"caption" text,
	"area" text,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"post_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"url" text NOT NULL,
	"storage_id" text NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "posts_user_day_unique" ON "posts" USING btree ("user_id","day");--> statement-breakpoint
CREATE INDEX "posts_day_created_idx" ON "posts" USING btree ("day","created_at");--> statement-breakpoint
CREATE INDEX "photos_post_idx" ON "photos" USING btree ("post_id");
