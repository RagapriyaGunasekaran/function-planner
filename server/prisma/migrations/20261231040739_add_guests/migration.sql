-- CreateEnum
CREATE TYPE "Reply" AS ENUM ('PENDING', 'COMING', 'MAYBE', 'NOT_COMING');

-- CreateEnum
CREATE TYPE "RepliedBy" AS ENUM ('GUEST', 'HOST');

-- AlterTable
ALTER TABLE "Occasion" ADD COLUMN     "attendancePercent" INTEGER NOT NULL DEFAULT 70,
ADD COLUMN     "collectReplies" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "headcountOverride" INTEGER;

-- CreateTable
CREATE TABLE "Family" (
    "id" SERIAL NOT NULL,
    "hostId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "relation" TEXT,
    "members" INTEGER NOT NULL DEFAULT 4,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Family_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Invite" (
    "id" SERIAL NOT NULL,
    "occasionId" INTEGER NOT NULL,
    "familyId" INTEGER NOT NULL,
    "token" TEXT NOT NULL,
    "members" INTEGER NOT NULL,
    "reply" "Reply" NOT NULL DEFAULT 'PENDING',
    "repliedBy" "RepliedBy",
    "replyNote" TEXT,
    "repliedAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "openedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Invite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Family_hostId_name_idx" ON "Family"("hostId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Family_hostId_phone_key" ON "Family"("hostId", "phone");

-- CreateIndex
CREATE UNIQUE INDEX "Invite_token_key" ON "Invite"("token");

-- CreateIndex
CREATE INDEX "Invite_occasionId_reply_idx" ON "Invite"("occasionId", "reply");

-- CreateIndex
CREATE UNIQUE INDEX "Invite_occasionId_familyId_key" ON "Invite"("occasionId", "familyId");

-- AddForeignKey
ALTER TABLE "Family" ADD CONSTRAINT "Family_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invite" ADD CONSTRAINT "Invite_occasionId_fkey" FOREIGN KEY ("occasionId") REFERENCES "Occasion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invite" ADD CONSTRAINT "Invite_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "Family"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- sanity checks, enforced by the database itself
ALTER TABLE "Family" ADD CONSTRAINT "Family_members_check" CHECK ("members" BETWEEN 1 AND 30);
ALTER TABLE "Invite" ADD CONSTRAINT "Invite_members_check" CHECK ("members" BETWEEN 1 AND 30);
ALTER TABLE "Occasion" ADD CONSTRAINT "Occasion_attendance_check" CHECK ("attendancePercent" BETWEEN 0 AND 100);
ALTER TABLE "Occasion" ADD CONSTRAINT "Occasion_override_check" CHECK ("headcountOverride" IS NULL OR "headcountOverride" >= 0);