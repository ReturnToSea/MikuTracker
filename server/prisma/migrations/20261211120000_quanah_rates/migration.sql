-- v6.1.1: the saved Quanah Settings' 3-2 / 3-3 rates an hour that are still exactly the old starting figures (from
-- a test before a patch) become the new ones (the owner, 2026-12-11): Crystals 3,568 -> 8,000, Silver tickets
-- 29 -> 20, Mapae Fragments 59 -> 4. Anything typed, emptied or not JSON stays as it is.
UPDATE "QuanahSettings" SET "data" = json_set("data", '$.rates.advanced.crystals', 8000) WHERE CASE WHEN json_valid("data") THEN json_extract("data", '$.rates.advanced.crystals') = 3568 ELSE 0 END;
UPDATE "QuanahSettings" SET "data" = json_set("data", '$.rates.advanced.silver', 20) WHERE CASE WHEN json_valid("data") THEN json_extract("data", '$.rates.advanced.silver') = 29 ELSE 0 END;
UPDATE "QuanahSettings" SET "data" = json_set("data", '$.rates.advanced.mapae', 4) WHERE CASE WHEN json_valid("data") THEN json_extract("data", '$.rates.advanced.mapae') = 59 ELSE 0 END;
