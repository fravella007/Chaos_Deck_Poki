ALTER TABLE `games` DROP COLUMN `stackedPenalty`;
--> statement-breakpoint
ALTER TABLE `players` DROP COLUMN `hasCalledUno`;
--> statement-breakpoint
ALTER TABLE `rooms` MODIFY COLUMN `maxPlayers` int NOT NULL DEFAULT 8;