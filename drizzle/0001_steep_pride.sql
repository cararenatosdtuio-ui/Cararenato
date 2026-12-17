CREATE TABLE `edges` (
	`uid` text NOT NULL,
	`other` text NOT NULL,
	`kind` text NOT NULL,
	PRIMARY KEY(`uid`, `other`, `kind`)
);
--> statement-breakpoint
CREATE TABLE `entries` (
	`id` text PRIMARY KEY NOT NULL,
	`uid` text NOT NULL,
	`kind` text NOT NULL,
	`target` text,
	`body` text NOT NULL,
	`ts` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `limits` (
	`id` text PRIMARY KEY NOT NULL,
	`hits` integer DEFAULT 1
);
--> statement-breakpoint
CREATE TABLE `members` (
	`id` text PRIMARY KEY NOT NULL,
	`username` text NOT NULL,
	`nick` text NOT NULL,
	`password` text NOT NULL,
	`day` text DEFAULT '',
	`canto` integer DEFAULT 0,
	`canato` integer DEFAULT 0,
	`items` text DEFAULT '[]',
	`blocked` integer DEFAULT 0
);
--> statement-breakpoint
CREATE UNIQUE INDEX `members_username_unique` ON `members` (`username`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`hash` text PRIMARY KEY NOT NULL,
	`uid` text NOT NULL,
	`expires` integer NOT NULL
);
