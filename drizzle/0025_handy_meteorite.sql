CREATE TABLE `master_repair_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`itemNumber` varchar(32) NOT NULL,
	`category` enum('labor','parts','shipping','other') NOT NULL,
	`description` varchar(255) NOT NULL,
	`defaultPrice` decimal(10,2) NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `master_repair_items_id` PRIMARY KEY(`id`),
	CONSTRAINT `master_repair_items_itemNumber_unique` UNIQUE(`itemNumber`)
);
--> statement-breakpoint
CREATE TABLE `rma_shipping_packages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`rmaId` int NOT NULL,
	`packageNumber` int NOT NULL DEFAULT 1,
	`description` varchar(255),
	`length` int NOT NULL,
	`width` int NOT NULL,
	`height` int NOT NULL,
	`weight` int NOT NULL,
	`dimensionSource` enum('product','manual') NOT NULL DEFAULT 'manual',
	`sourceProductId` int,
	`veeqoOrderId` varchar(128),
	`veeqoShipmentId` varchar(128),
	`trackingNumber` varchar(128),
	`trackingCarrier` varchar(64),
	`labelUrl` varchar(512),
	`shippedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `rma_shipping_packages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `rma_charge_items` ADD `masterRepairItemId` int;--> statement-breakpoint
ALTER TABLE `rma_charge_items` ADD `itemNumber` varchar(32) NOT NULL;--> statement-breakpoint
ALTER TABLE `rma_requests` ADD `squareInvoiceId` varchar(128);--> statement-breakpoint
ALTER TABLE `rma_requests` ADD `squarePaymentLinkId` varchar(128);--> statement-breakpoint
ALTER TABLE `rma_requests` ADD `squareOrderId` varchar(128);--> statement-breakpoint
ALTER TABLE `rma_requests` ADD `paidAt` timestamp;--> statement-breakpoint
ALTER TABLE `rma_requests` ADD `paymentUrl` varchar(512);--> statement-breakpoint
ALTER TABLE `rma_charge_items` DROP COLUMN `partNumber`;