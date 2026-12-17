CREATE TABLE `playtime` (
	`uid` text NOT NULL,
	`room` integer NOT NULL,
	`day` text NOT NULL,
	`ms` integer NOT NULL,
	PRIMARY KEY(`uid`, `room`)
);
--> statement-breakpoint
CREATE TABLE `presence` (
	`uid` text PRIMARY KEY NOT NULL,
	`room` integer NOT NULL,
	`x` integer NOT NULL,
	`y` integer NOT NULL,
	`z` integer NOT NULL,
	`ts` integer NOT NULL
);
