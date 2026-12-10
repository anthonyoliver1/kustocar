-- Preço por unidade passa de centavos para milésimos de real (R$ 6,299 → 6299).
ALTER TABLE `fueling_lines` RENAME COLUMN `price_per_unit_cents` TO `price_per_unit_milli`;
--> statement-breakpoint
UPDATE `fueling_lines` SET `price_per_unit_milli` = `price_per_unit_milli` * 10;
