-- V12: 請求（payment_requests）に、請求した日時を記録する（docs/payment-request.md の「送った請求を見る」）
-- 今までの請求は日時がわからないので NULL のままにする（いま足した日時で埋めると、正しくない日時になる）。
-- 列を足してから初期値を付けると、今までの行は NULL のまま、これからの請求にだけ日時が入る

ALTER TABLE payment_requests ADD COLUMN created_at TIMESTAMPTZ;
ALTER TABLE payment_requests ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
