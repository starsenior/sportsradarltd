CREATE TABLE `rma_charge_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`rmaId` int NOT NULL,
	`rmaItemId` int,
	`chargeType` enum('labor','parts','shipping','other') NOT NULL,
	`description` varchar(255) NOT NULL,
	`partNumber` varchar(64),
	`quantity` int NOT NULL DEFAULT 1,
	`unitPrice` decimal(10,2) NOT NULL,
	`totalPrice` decimal(10,2) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `rma_charge_items_id` PRIMARY KEY(`id`)
);
