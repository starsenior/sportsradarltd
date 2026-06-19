CREATE TABLE `health_alerts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`alertType` enum('service_down','slow_response','recovery','warning') NOT NULL,
	`serviceName` varchar(64),
	`severity` enum('critical','warning','info') NOT NULL,
	`title` varchar(255) NOT NULL,
	`message` text NOT NULL,
	`details` text,
	`acknowledged` boolean NOT NULL DEFAULT false,
	`acknowledgedBy` int,
	`acknowledgedAt` timestamp,
	`resolvedAt` timestamp,
	`emailSent` boolean NOT NULL DEFAULT false,
	`timestamp` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `health_alerts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `health_check_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`timestamp` timestamp NOT NULL DEFAULT (now()),
	`overallStatus` enum('healthy','unhealthy','warning') NOT NULL,
	`totalServices` int NOT NULL,
	`healthyCount` int NOT NULL,
	`unhealthyCount` int NOT NULL,
	`warningCount` int NOT NULL,
	`averageResponseTime` int,
	`slowestService` varchar(64),
	`slowestResponseTime` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `health_check_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `service_response_times` (
	`id` int AUTO_INCREMENT NOT NULL,
	`serviceName` varchar(64) NOT NULL,
	`status` enum('healthy','unhealthy','warning') NOT NULL,
	`responseTime` int,
	`message` text,
	`timestamp` timestamp NOT NULL DEFAULT (now()),
	`healthCheckId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `service_response_times_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `uptime_records` (
	`id` int AUTO_INCREMENT NOT NULL,
	`date` date NOT NULL,
	`serviceName` varchar(64) NOT NULL,
	`totalChecks` int NOT NULL DEFAULT 0,
	`successfulChecks` int NOT NULL DEFAULT 0,
	`failedChecks` int NOT NULL DEFAULT 0,
	`uptimePercentage` decimal(5,2),
	`averageResponseTime` int,
	`minResponseTime` int,
	`maxResponseTime` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `uptime_records_id` PRIMARY KEY(`id`)
);
