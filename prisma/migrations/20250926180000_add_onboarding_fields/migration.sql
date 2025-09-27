-- Add onboarding fields to User
ALTER TABLE "public"."User"
ADD COLUMN "onboardingCompleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "onboardingAnswers" JSONB;


