-- CreateTable
CREATE TABLE "ArriveeQuotidienne" (
    "jour" DATE NOT NULL,
    "arrivee" TEXT NOT NULL,
    "visites" INTEGER NOT NULL DEFAULT 0,
    "essais" INTEGER NOT NULL DEFAULT 0,
    "inscriptions" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ArriveeQuotidienne_pkey" PRIMARY KEY ("jour","arrivee")
);
