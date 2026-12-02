CREATE TYPE "public"."event_status" AS ENUM('rascunho', 'ativo', 'encerrado');--> statement-breakpoint
CREATE TYPE "public"."journey_mode" AS ENUM('qr', 'tablet');--> statement-breakpoint
CREATE TYPE "public"."link_type" AS ENUM('principal', 'complementar');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('admin', 'operador');--> statement-breakpoint
CREATE TABLE "app_user" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(120) NOT NULL,
	"email" varchar(254) NOT NULL,
	"role" "user_role" NOT NULL,
	"password_hash" text NOT NULL,
	"must_change_password" boolean DEFAULT true NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"failed_attempts" smallint DEFAULT 0 NOT NULL,
	"locked_until" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"action" varchar(64) NOT NULL,
	"entity" varchar(64) NOT NULL,
	"entity_id" varchar(64),
	"details" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "business_unit" (
	"id" varchar(24) PRIMARY KEY NOT NULL,
	"name" varchar(80) NOT NULL,
	"description" varchar(140),
	"display_order" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contact" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"name" varchar(120),
	"email" varchar(254),
	"whatsapp" varchar(11),
	"organization" varchar(120),
	"city" varchar(80),
	"uf" varchar(2),
	"marketing_opt_in" boolean DEFAULT false NOT NULL,
	"consent_at" timestamp with time zone,
	"anonymized_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "content_version" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"snapshot" jsonb NOT NULL,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_by" uuid
);
--> statement-breakpoint
CREATE TABLE "event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(40) NOT NULL,
	"name" varchar(120) NOT NULL,
	"location" varchar(120),
	"starts_on" date,
	"ends_on" date,
	"status" "event_status" DEFAULT 'rascunho' NOT NULL,
	"is_test" boolean DEFAULT false NOT NULL,
	"idle_timeout_seconds" smallint DEFAULT 90 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "journey" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"contact_id" uuid,
	"content_version_id" uuid NOT NULL,
	"mode" "journey_mode" NOT NULL,
	"profile_id" varchar(24),
	"need_ids" varchar(24)[],
	"result" jsonb,
	"unit_ids" varchar(24)[],
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"profile_at" timestamp with time zone,
	"needs_at" timestamp with time zone,
	"registered_at" timestamp with time zone,
	"result_at" timestamp with time zone,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "need" (
	"id" varchar(24) PRIMARY KEY NOT NULL,
	"profile_id" varchar(24) NOT NULL,
	"name" varchar(140) NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "need_solution" (
	"need_id" varchar(24) NOT NULL,
	"solution_id" varchar(24) NOT NULL,
	"type" "link_type" NOT NULL,
	CONSTRAINT "need_solution_need_id_solution_id_pk" PRIMARY KEY("need_id","solution_id")
);
--> statement-breakpoint
CREATE TABLE "profile" (
	"id" varchar(24) PRIMARY KEY NOT NULL,
	"name" varchar(80) NOT NULL,
	"description" varchar(140),
	"title" varchar(40),
	"title_description" varchar(280),
	"is_partner" boolean DEFAULT false NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"token_hash" varchar(64) PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "setting" (
	"key" varchar(64) PRIMARY KEY NOT NULL,
	"value" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "solution" (
	"id" varchar(24) PRIMARY KEY NOT NULL,
	"name" varchar(80) NOT NULL,
	"description" varchar(140),
	"display_order" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "solution_unit" (
	"solution_id" varchar(24) NOT NULL,
	"unit_id" varchar(24) NOT NULL,
	CONSTRAINT "solution_unit_solution_id_unit_id_pk" PRIMARY KEY("solution_id","unit_id")
);
--> statement-breakpoint
CREATE TABLE "spin_code" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"contact_id" uuid NOT NULL,
	"code" varchar(6) NOT NULL,
	"spun_at" timestamp with time zone,
	"spun_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "spin_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"spin_code_id" uuid NOT NULL,
	"action" varchar(16) NOT NULL,
	"operator_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ui_text" (
	"key" varchar(64) PRIMARY KEY NOT NULL,
	"screen" varchar(60) NOT NULL,
	"element" varchar(60) NOT NULL,
	"value" text NOT NULL,
	"max_length" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "contact" ADD CONSTRAINT "contact_event_id_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."event"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journey" ADD CONSTRAINT "journey_event_id_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."event"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journey" ADD CONSTRAINT "journey_contact_id_contact_id_fk" FOREIGN KEY ("contact_id") REFERENCES "public"."contact"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journey" ADD CONSTRAINT "journey_content_version_id_content_version_id_fk" FOREIGN KEY ("content_version_id") REFERENCES "public"."content_version"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "need" ADD CONSTRAINT "need_profile_id_profile_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "need_solution" ADD CONSTRAINT "need_solution_need_id_need_id_fk" FOREIGN KEY ("need_id") REFERENCES "public"."need"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "need_solution" ADD CONSTRAINT "need_solution_solution_id_solution_id_fk" FOREIGN KEY ("solution_id") REFERENCES "public"."solution"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solution_unit" ADD CONSTRAINT "solution_unit_solution_id_solution_id_fk" FOREIGN KEY ("solution_id") REFERENCES "public"."solution"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solution_unit" ADD CONSTRAINT "solution_unit_unit_id_business_unit_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."business_unit"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "spin_code" ADD CONSTRAINT "spin_code_event_id_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."event"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "spin_code" ADD CONSTRAINT "spin_code_contact_id_contact_id_fk" FOREIGN KEY ("contact_id") REFERENCES "public"."contact"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "spin_log" ADD CONSTRAINT "spin_log_spin_code_id_spin_code_id_fk" FOREIGN KEY ("spin_code_id") REFERENCES "public"."spin_code"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "app_user_email_uq" ON "app_user" USING btree ("email");--> statement-breakpoint
CREATE INDEX "audit_at_idx" ON "audit_log" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "contact_event_email_uq" ON "contact" USING btree ("event_id","email") WHERE "contact"."email" is not null;--> statement-breakpoint
CREATE INDEX "contact_event_whatsapp_idx" ON "contact" USING btree ("event_id","whatsapp");--> statement-breakpoint
CREATE UNIQUE INDEX "event_slug_uq" ON "event" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "journey_event_started_idx" ON "journey" USING btree ("event_id","started_at");--> statement-breakpoint
CREATE INDEX "journey_contact_idx" ON "journey" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "need_profile_idx" ON "need" USING btree ("profile_id");--> statement-breakpoint
CREATE INDEX "session_user_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "spin_event_contact_uq" ON "spin_code" USING btree ("event_id","contact_id");--> statement-breakpoint
CREATE UNIQUE INDEX "spin_event_code_uq" ON "spin_code" USING btree ("event_id","code");