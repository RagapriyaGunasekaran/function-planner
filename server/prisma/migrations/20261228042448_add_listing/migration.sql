-- CreateEnum
CREATE TYPE "Category" AS ENUM ('HALL', 'DECORATION', 'CATERING', 'PRIEST', 'PHOTOGRAPHY', 'MUSIC', 'MAKEUP', 'RETURN_GIFTS', 'INVITATION_PRINTING');

-- CreateEnum
CREATE TYPE "PriceUnit" AS ENUM ('PER_EVENT', 'PER_PLATE', 'PER_GUEST');

-- CreateTable
CREATE TABLE "Listing" (
    "id" SERIAL NOT NULL,
    "vendorId" INTEGER NOT NULL,
    "category" "Category" NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "area" TEXT,
    "description" TEXT NOT NULL,
    "priceFrom" INTEGER NOT NULL,
    "priceUnit" "PriceUnit" NOT NULL DEFAULT 'PER_EVENT',
    "capacity" INTEGER,
    "imageUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Listing_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Listing_vendorId_key" ON "Listing"("vendorId");

-- CreateIndex
CREATE INDEX "Listing_category_city_idx" ON "Listing"("category", "city");

-- AddForeignKey
ALTER TABLE "Listing" ADD CONSTRAINT "Listing_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
