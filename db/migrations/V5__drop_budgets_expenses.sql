-- V5: なくした使いすぎ機能のテーブル（月の上限と、手で記録した支出）を消す。
-- 中のデータも消え、元に戻せない。ほかのテーブルからは参照していない。

DROP TABLE IF EXISTS expenses;
DROP TABLE IF EXISTS budgets;
