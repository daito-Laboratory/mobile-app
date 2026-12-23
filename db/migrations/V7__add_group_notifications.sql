-- V7: グループに追加されたときのお知らせを、notifications に入れられるようにする。

ALTER TABLE notifications ADD COLUMN group_id BIGINT REFERENCES user_groups (id) ON DELETE CASCADE;
ALTER TABLE notifications ADD COLUMN added_by BIGINT REFERENCES users (id);

ALTER TABLE notifications DROP CONSTRAINT notifications_type_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_type_check
    CHECK (type IN ('TRANSFER_RECEIVED', 'PAYMENT_REQUESTED', 'GROUP_ADDED'));

-- 種類に合う元のデータだけを持つ
ALTER TABLE notifications DROP CONSTRAINT notifications_source_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_source_check CHECK (
    (type = 'TRANSFER_RECEIVED' AND transfer_id IS NOT NULL AND payment_request_id IS NULL
        AND group_id IS NULL AND added_by IS NULL)
    OR (type = 'PAYMENT_REQUESTED' AND payment_request_id IS NOT NULL AND transfer_id IS NULL
        AND group_id IS NULL AND added_by IS NULL)
    OR (type = 'GROUP_ADDED' AND group_id IS NOT NULL AND added_by IS NOT NULL
        AND transfer_id IS NULL AND payment_request_id IS NULL)
);
