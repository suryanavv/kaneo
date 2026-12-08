CREATE TABLE "project_page" (
	"id" text PRIMARY KEY NOT NULL,
	"project_id" text NOT NULL,
	"parent_id" text,
	"title" text DEFAULT '' NOT NULL,
	"icon" text,
	"content" text DEFAULT '' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"visibility" text DEFAULT 'project' NOT NULL,
	"locked_at" timestamp,
	"created_by" text,
	"updated_by" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT (now() AT TIME ZONE 'utc') NOT NULL,
	"updated_at" timestamp DEFAULT (now() AT TIME ZONE 'utc') NOT NULL
);
--> statement-breakpoint
ALTER TABLE "asset" ADD COLUMN "page_id" text;--> statement-breakpoint
ALTER TABLE "project_page" ADD CONSTRAINT "project_page_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "project_page" ADD CONSTRAINT "project_page_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "project_page" ADD CONSTRAINT "project_page_updated_by_user_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "project_page" ADD CONSTRAINT "project_page_parent_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."project_page"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "project_page_tree_idx" ON "project_page" USING btree ("project_id","parent_id","position");--> statement-breakpoint
CREATE INDEX "project_page_parentId_idx" ON "project_page" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "project_page_createdBy_idx" ON "project_page" USING btree ("created_by");--> statement-breakpoint
ALTER TABLE "asset" ADD CONSTRAINT "asset_page_id_project_page_id_fk" FOREIGN KEY ("page_id") REFERENCES "public"."project_page"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "asset_pageId_idx" ON "asset" USING btree ("page_id");