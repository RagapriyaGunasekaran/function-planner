-- CreateEnum
CREATE TYPE "QuotationStatus" AS ENUM ('SENT', 'ACCEPTED', 'DECLINED', 'REVISION_REQUESTED', 'EXPIRED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('CONFIRMED', 'CANCELLED');

-- AlterTable
ALTER TABLE "Listing" ADD COLUMN     "quoteSeq" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "Quotation" (
    "id" SERIAL NOT NULL,
    "requestId" INTEGER NOT NULL,
    "number" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "status" "QuotationStatus" NOT NULL DEFAULT 'SENT',
    "validUntil" DATE NOT NULL,
    "guests" INTEGER NOT NULL,
    "discount" INTEGER NOT NULL DEFAULT 0,
    "totalAmount" INTEGER NOT NULL,
    "advancePercent" INTEGER NOT NULL DEFAULT 20,
    "terms" TEXT,
    "message" TEXT,
    "hostNote" TEXT,
    "systemNote" TEXT,
    "respondedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Quotation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuotationItem" (
    "id" SERIAL NOT NULL,
    "quotationId" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPrice" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,

    CONSTRAINT "QuotationItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Booking" (
    "id" SERIAL NOT NULL,
    "requestId" INTEGER NOT NULL,
    "quotationId" INTEGER NOT NULL,
    "listingId" INTEGER NOT NULL,
    "occasionId" INTEGER NOT NULL,
    "category" "Category" NOT NULL,
    "date" DATE NOT NULL,
    "totalAmount" INTEGER NOT NULL,
    "advancePercent" INTEGER NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'CONFIRMED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Quotation_status_validUntil_idx" ON "Quotation"("status", "validUntil");

-- CreateIndex
CREATE UNIQUE INDEX "Quotation_requestId_version_key" ON "Quotation"("requestId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_requestId_key" ON "Booking"("requestId");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_quotationId_key" ON "Booking"("quotationId");

-- CreateIndex
CREATE INDEX "Booking_listingId_date_idx" ON "Booking"("listingId", "date");

-- AddForeignKey
ALTER TABLE "Quotation" ADD CONSTRAINT "Quotation_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "ServiceRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuotationItem" ADD CONSTRAINT "QuotationItem_quotationId_fkey" FOREIGN KEY ("quotationId") REFERENCES "Quotation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "ServiceRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_quotationId_fkey" FOREIGN KEY ("quotationId") REFERENCES "Quotation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_occasionId_fkey" FOREIGN KEY ("occasionId") REFERENCES "Occasion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- one confirmed booking per vendor and date
CREATE UNIQUE INDEX "Booking_vendor_date_confirmed"
ON "Booking" ("listingId", "date") WHERE "status" = 'CONFIRMED';

-- one confirmed vendor per category in a function
CREATE UNIQUE INDEX "Booking_function_category_confirmed"
ON "Booking" ("occasionId", "category") WHERE "status" = 'CONFIRMED';

-- money sanity checks, enforced by the database itself
ALTER TABLE "Quotation" ADD CONSTRAINT "Quotation_amounts_check"
  CHECK ("totalAmount" > 0 AND "discount" >= 0 AND "advancePercent" BETWEEN 0 AND 100);
ALTER TABLE "QuotationItem" ADD CONSTRAINT "QuotationItem_amounts_check"
  CHECK ("quantity" > 0 AND "unitPrice" >= 0 AND "amount" >= 0);