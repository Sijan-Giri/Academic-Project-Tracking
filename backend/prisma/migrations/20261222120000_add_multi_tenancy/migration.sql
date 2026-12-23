-- ============================================================
-- Migration: add_multi_tenancy
-- Adds Institution tenant table, backfills existing records
-- into 'default-institution', scopes unique constraints per
-- institution, and enforces foreign keys across all 29 tables.
-- ============================================================

-- CreateEnum
CREATE TYPE "InstitutionStatus" AS ENUM ('TRIAL', 'ACTIVE', 'SUSPENDED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PlanTier" AS ENUM ('FREE', 'BASIC', 'PRO');

-- CreateTable
CREATE TABLE "Institution" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "logoUrl" TEXT,
    "contactEmail" TEXT,
    "status" "InstitutionStatus" NOT NULL DEFAULT 'TRIAL',
    "plan" "PlanTier" NOT NULL DEFAULT 'FREE',
    "trialEndsAt" TIMESTAMP(3),
    "maxStudents" INTEGER NOT NULL DEFAULT 100,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Institution_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Institution_slug_key" ON "Institution"("slug");

-- Seed default institution so existing data migrates with zero data loss
INSERT INTO "Institution" ("id", "name", "slug", "status", "plan", "maxStudents", "createdAt", "updatedAt")
VALUES ('default-institution', 'Default Institution', 'default', 'ACTIVE', 'PRO', 10000, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

-- Add institutionId with temporary DEFAULT so existing rows are backfilled
-- without triggering BEFORE UPDATE triggers (e.g., evaluation_lock_check).
ALTER TABLE "User" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "User" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "Department" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "Department" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "AcademicYear" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "AcademicYear" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "Batch" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "Batch" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "Semester" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "Semester" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "StudentProfile" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "StudentProfile" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "FacultyProfile" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "FacultyProfile" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "Team" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "Team" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "TeamMember" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "TeamMember" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "TeamInvitation" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "TeamInvitation" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "Project" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "Project" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "GuideAssignment" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "GuideAssignment" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "ReviewStageTemplate" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "ReviewStageTemplate" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "ReviewStage" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "ReviewStage" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "ReviewSchedule" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "ReviewSchedule" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "PanelAssignment" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "PanelAssignment" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "EvaluationCriteria" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "EvaluationCriteria" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "evaluations" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "evaluations" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "EvaluationScore" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "EvaluationScore" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "Milestone" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "Milestone" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "Submission" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "Submission" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "File" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "File" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "Notification" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "Notification" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "Announcement" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "Announcement" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "AuditLog" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "AuditLog" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "Settings" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "Settings" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "Conversation" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "Conversation" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "ConversationParticipant" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "ConversationParticipant" ALTER COLUMN "institutionId" DROP DEFAULT;

ALTER TABLE "Message" ADD COLUMN "institutionId" TEXT NOT NULL DEFAULT 'default-institution';
ALTER TABLE "Message" ALTER COLUMN "institutionId" DROP DEFAULT;

-- Replace global unique indexes with per-institution composite unique indexes
DROP INDEX IF EXISTS "Department_name_key";
DROP INDEX IF EXISTS "Department_code_key";
DROP INDEX IF EXISTS "Settings_key_key";
DROP INDEX IF EXISTS "StudentProfile_studentId_key";
DROP INDEX IF EXISTS "FacultyProfile_facultyId_key";

CREATE UNIQUE INDEX "Department_institutionId_name_key" ON "Department"("institutionId", "name");
CREATE UNIQUE INDEX "Department_institutionId_code_key" ON "Department"("institutionId", "code");
CREATE UNIQUE INDEX "Settings_institutionId_key_key" ON "Settings"("institutionId", "key");
CREATE UNIQUE INDEX "StudentProfile_institutionId_studentId_key" ON "StudentProfile"("institutionId", "studentId");
CREATE UNIQUE INDEX "FacultyProfile_institutionId_facultyId_key" ON "FacultyProfile"("institutionId", "facultyId");

-- Create tenant indexes
CREATE INDEX "User_institutionId_idx" ON "User"("institutionId");
CREATE INDEX "Department_institutionId_idx" ON "Department"("institutionId");
CREATE INDEX "AcademicYear_institutionId_idx" ON "AcademicYear"("institutionId");
CREATE INDEX "Batch_institutionId_idx" ON "Batch"("institutionId");
CREATE INDEX "Semester_institutionId_idx" ON "Semester"("institutionId");
CREATE INDEX "StudentProfile_institutionId_idx" ON "StudentProfile"("institutionId");
CREATE INDEX "FacultyProfile_institutionId_idx" ON "FacultyProfile"("institutionId");
CREATE INDEX "Team_institutionId_idx" ON "Team"("institutionId");
CREATE INDEX "TeamMember_institutionId_idx" ON "TeamMember"("institutionId");
CREATE INDEX "TeamInvitation_institutionId_idx" ON "TeamInvitation"("institutionId");
CREATE INDEX "Project_institutionId_idx" ON "Project"("institutionId");
CREATE INDEX "GuideAssignment_institutionId_idx" ON "GuideAssignment"("institutionId");
CREATE INDEX "ReviewStageTemplate_institutionId_idx" ON "ReviewStageTemplate"("institutionId");
CREATE INDEX "ReviewStage_institutionId_idx" ON "ReviewStage"("institutionId");
CREATE INDEX "ReviewSchedule_institutionId_idx" ON "ReviewSchedule"("institutionId");
CREATE INDEX "PanelAssignment_institutionId_idx" ON "PanelAssignment"("institutionId");
CREATE INDEX "EvaluationCriteria_institutionId_idx" ON "EvaluationCriteria"("institutionId");
CREATE INDEX "evaluations_institutionId_idx" ON "evaluations"("institutionId");
CREATE INDEX "EvaluationScore_institutionId_idx" ON "EvaluationScore"("institutionId");
CREATE INDEX "Milestone_institutionId_idx" ON "Milestone"("institutionId");
CREATE INDEX "Submission_institutionId_idx" ON "Submission"("institutionId");
CREATE INDEX "File_institutionId_idx" ON "File"("institutionId");
CREATE INDEX "Notification_institutionId_idx" ON "Notification"("institutionId");
CREATE INDEX "Announcement_institutionId_idx" ON "Announcement"("institutionId");
CREATE INDEX "AuditLog_institutionId_idx" ON "AuditLog"("institutionId");
CREATE INDEX "Settings_institutionId_idx" ON "Settings"("institutionId");
CREATE INDEX "Conversation_institutionId_idx" ON "Conversation"("institutionId");
CREATE INDEX "ConversationParticipant_institutionId_idx" ON "ConversationParticipant"("institutionId");
CREATE INDEX "Message_institutionId_idx" ON "Message"("institutionId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Department" ADD CONSTRAINT "Department_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AcademicYear" ADD CONSTRAINT "AcademicYear_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Batch" ADD CONSTRAINT "Batch_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Semester" ADD CONSTRAINT "Semester_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StudentProfile" ADD CONSTRAINT "StudentProfile_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FacultyProfile" ADD CONSTRAINT "FacultyProfile_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Team" ADD CONSTRAINT "Team_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TeamMember" ADD CONSTRAINT "TeamMember_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TeamInvitation" ADD CONSTRAINT "TeamInvitation_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Project" ADD CONSTRAINT "Project_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GuideAssignment" ADD CONSTRAINT "GuideAssignment_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ReviewStageTemplate" ADD CONSTRAINT "ReviewStageTemplate_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ReviewStage" ADD CONSTRAINT "ReviewStage_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ReviewSchedule" ADD CONSTRAINT "ReviewSchedule_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PanelAssignment" ADD CONSTRAINT "PanelAssignment_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EvaluationCriteria" ADD CONSTRAINT "EvaluationCriteria_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "evaluations" ADD CONSTRAINT "evaluations_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EvaluationScore" ADD CONSTRAINT "EvaluationScore_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Milestone" ADD CONSTRAINT "Milestone_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Submission" ADD CONSTRAINT "Submission_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "File" ADD CONSTRAINT "File_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Announcement" ADD CONSTRAINT "Announcement_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Settings" ADD CONSTRAINT "Settings_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ConversationParticipant" ADD CONSTRAINT "ConversationParticipant_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Message" ADD CONSTRAINT "Message_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
