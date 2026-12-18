-- CreateTable
CREATE TABLE "ProductType" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "isWatch" BOOLEAN NOT NULL DEFAULT false,
    "packagingCostCop" INTEGER NOT NULL DEFAULT 0,
    "applyPackagingLocal" BOOLEAN NOT NULL DEFAULT true,
    "applyPackagingWeb" BOOLEAN NOT NULL DEFAULT true,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ProductType_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ProductType_name_key" ON "ProductType"("name");
CREATE UNIQUE INDEX "ProductType_slug_key" ON "ProductType"("slug");
CREATE INDEX "ProductType_active_deletedAt_idx" ON "ProductType"("active", "deletedAt");

ALTER TABLE "Watch" ADD COLUMN "productTypeId" TEXT;
ALTER TABLE "Watch" ALTER COLUMN "movementType" DROP NOT NULL;
CREATE INDEX "Watch_productTypeId_idx" ON "Watch"("productTypeId");
ALTER TABLE "Watch" ADD CONSTRAINT "Watch_productTypeId_fkey" FOREIGN KEY ("productTypeId") REFERENCES "ProductType"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "OrderItem" ADD COLUMN "packagingCostSnapshot" INTEGER NOT NULL DEFAULT 0;

INSERT INTO "ProductType" ("id", "name", "slug", "isWatch", "packagingCostCop", "applyPackagingLocal", "applyPackagingWeb", "active", "createdAt", "updatedAt")
SELECT 'seed_product_type_reloj', 'Reloj', 'reloj', true, 4000, true, true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "ProductType" WHERE "slug" = 'reloj');

INSERT INTO "ProductType" ("id", "name", "slug", "isWatch", "packagingCostCop", "applyPackagingLocal", "applyPackagingWeb", "active", "createdAt", "updatedAt")
SELECT 'seed_product_type_gorra', 'Gorra', 'gorra', false, 0, false, false, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "ProductType" WHERE "slug" = 'gorra');

UPDATE "Watch"
SET "productTypeId" = (SELECT "id" FROM "ProductType" WHERE "slug" = 'reloj')
WHERE "productTypeId" IS NULL;
