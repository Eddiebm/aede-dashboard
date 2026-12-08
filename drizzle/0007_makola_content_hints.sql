-- Optional Makola bridge: AEDE works fine with these columns null.
ALTER TABLE `brands` ADD COLUMN `makolaProductSlug` varchar(128) NULL;
ALTER TABLE `brands` ADD COLUMN `contentHints` text NULL;
ALTER TABLE `brands` ADD COLUMN `contentHintsUpdatedAt` timestamp NULL;
CREATE UNIQUE INDEX `brands_makola_product_slug` ON `brands` (`makolaProductSlug`);
