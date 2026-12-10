CREATE TABLE `expense_items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`expense_id` integer NOT NULL,
	`description` text NOT NULL,
	`amount_cents` integer NOT NULL,
	FOREIGN KEY (`expense_id`) REFERENCES `expenses`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `expenses` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`vehicle_id` integer NOT NULL,
	`category` text NOT NULL,
	`description` text NOT NULL,
	`amount_cents` integer NOT NULL,
	`date` text NOT NULL,
	`odometer_km` integer,
	`place` text,
	`payment_method` text,
	`notes` text,
	`receipt_uri` text,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `fueling_lines` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`fueling_id` integer NOT NULL,
	`fuel_type` text NOT NULL,
	`quantity` real NOT NULL,
	`price_per_unit_cents` integer NOT NULL,
	FOREIGN KEY (`fueling_id`) REFERENCES `fuelings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `fuelings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`expense_id` integer NOT NULL,
	`full_tank` integer NOT NULL,
	`discount_cents` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`expense_id`) REFERENCES `expenses`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `fuelings_expense_id_unique` ON `fuelings` (`expense_id`);--> statement-breakpoint
CREATE TABLE `reminders` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`vehicle_id` integer NOT NULL,
	`kind` text NOT NULL,
	`title` text NOT NULL,
	`due_date` text,
	`due_odometer_km` integer,
	`amount_cents` integer,
	`installments` integer,
	`status` text DEFAULT 'pendente' NOT NULL,
	`notification_id` text,
	FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `vehicles` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`type` text NOT NULL,
	`brand` text NOT NULL,
	`model` text NOT NULL,
	`year_manufacture` integer NOT NULL,
	`year_model` integer NOT NULL,
	`plate` text NOT NULL,
	`nickname` text,
	`fuels_accepted` text NOT NULL,
	`tank_capacity_l` real NOT NULL,
	`odometer_km` integer NOT NULL,
	`renavam` text,
	`ipva_payment` text NOT NULL,
	`insurer` text,
	`policy_end_date` text,
	`reminders_enabled` integer NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL
);
