CREATE TABLE `gameLogs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`gameId` int NOT NULL,
	`playerId` int,
	`action` varchar(50) NOT NULL,
	`details` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `gameLogs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `gameStates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`gameId` int NOT NULL,
	`state` text NOT NULL,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `gameStates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `games` (
	`id` int AUTO_INCREMENT NOT NULL,
	`roomId` int NOT NULL,
	`status` enum('not_started','in_progress','finished') NOT NULL DEFAULT 'not_started',
	`currentPlayerIndex` int NOT NULL DEFAULT 0,
	`direction` enum('clockwise','counterclockwise') NOT NULL DEFAULT 'clockwise',
	`drawPileCount` int NOT NULL DEFAULT 0,
	`discardPileTop` text,
	`stackedPenalty` int NOT NULL DEFAULT 0,
	`winner` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `games_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `hands` (
	`id` int AUTO_INCREMENT NOT NULL,
	`playerId` int NOT NULL,
	`gameId` int NOT NULL,
	`cards` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `hands_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `players` (
	`id` int AUTO_INCREMENT NOT NULL,
	`gameId` int NOT NULL,
	`userId` int NOT NULL,
	`position` int NOT NULL,
	`handCount` int NOT NULL DEFAULT 0,
	`isKnockedOut` boolean NOT NULL DEFAULT false,
	`hasCalledUno` boolean NOT NULL DEFAULT false,
	`score` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `players_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `rooms` (
	`id` int AUTO_INCREMENT NOT NULL,
	`roomCode` varchar(6) NOT NULL,
	`name` varchar(100) NOT NULL,
	`createdBy` int NOT NULL,
	`isPublic` boolean NOT NULL DEFAULT true,
	`maxPlayers` int NOT NULL DEFAULT 6,
	`scoringEnabled` boolean NOT NULL DEFAULT false,
	`ruleConfig` text,
	`status` enum('waiting','playing','finished') NOT NULL DEFAULT 'waiting',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `rooms_id` PRIMARY KEY(`id`),
	CONSTRAINT `rooms_roomCode_unique` UNIQUE(`roomCode`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD `displayName` varchar(100);--> statement-breakpoint
ALTER TABLE `users` ADD `avatar` varchar(500);