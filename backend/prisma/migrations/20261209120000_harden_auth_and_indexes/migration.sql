-- Reset tokens are now stored as SHA-256 hashes. Any outstanding plaintext tokens
-- would no longer match, so clear them (users can simply request a new link).
UPDATE "User" SET "resetToken" = NULL, "resetTokenExpiry" = NULL WHERE "resetToken" IS NOT NULL;

-- CreateIndex
CREATE INDEX "Order_userId_idx" ON "Order"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "User_resetToken_key" ON "User"("resetToken");
