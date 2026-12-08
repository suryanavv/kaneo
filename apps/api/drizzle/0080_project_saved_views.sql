CREATE TABLE "project_saved_view" (
	"id" text PRIMARY KEY NOT NULL,
	"project_id" text NOT NULL,
	"created_by" text,
	"shared" boolean DEFAULT false NOT NULL,
	"name" text NOT NULL,
	"layout" text NOT NULL,
	"filters" jsonb NOT NULL,
	"sort" jsonb NOT NULL,
	"include_subtasks" boolean,
	"created_at" timestamp DEFAULT (now() AT TIME ZONE 'utc') NOT NULL,
	"updated_at" timestamp DEFAULT (now() AT TIME ZONE 'utc') NOT NULL
);
--> statement-breakpoint
ALTER TABLE "project_saved_view" ADD CONSTRAINT "project_saved_view_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "project_saved_view" ADD CONSTRAINT "project_saved_view_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "project_saved_view_project_idx" ON "project_saved_view" USING btree ("project_id","shared");--> statement-breakpoint
CREATE INDEX "project_saved_view_createdBy_idx" ON "project_saved_view" USING btree ("created_by");