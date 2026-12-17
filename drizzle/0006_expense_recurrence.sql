ALTER TABLE `expenses` ADD `recurrence` text;--> statement-breakpoint
ALTER TABLE `expenses` ADD `recurring_from_id` integer REFERENCES expenses(id) ON DELETE set null;