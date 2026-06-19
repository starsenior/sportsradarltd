ALTER TABLE `rma_items` ADD `itemReceived` boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE `rma_items` ADD `itemReceivedAt` timestamp;--> statement-breakpoint
ALTER TABLE `rma_items` ADD `itemReceivedNotes` text;--> statement-breakpoint
ALTER TABLE `rma_items` ADD `itemReceivedCondition` enum('as_described','different_than_described','damaged_in_shipping');--> statement-breakpoint
ALTER TABLE `rma_requests` ADD `customerReturnTrackingNumber` varchar(128);--> statement-breakpoint
ALTER TABLE `rma_requests` ADD `customerReturnCarrier` varchar(64);--> statement-breakpoint
ALTER TABLE `rma_requests` ADD `customerReturnShippedDate` timestamp;