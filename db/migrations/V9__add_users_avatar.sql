-- V9: 自分のアイコンを決められるようにする（docs/user-settings.md の「アイコン」）
-- 何も決めていない人は、どれも空（NULL）のまま。画面では表示名の頭文字を出す

ALTER TABLE users
    ADD COLUMN avatar_emoji      VARCHAR(16),   -- 絵文字（用意した中から選ぶ。API で確かめる）
    ADD COLUMN avatar_color      VARCHAR(7)     -- 絵文字の背景の色（#rrggbb。用意した中から選ぶ）
        CHECK (avatar_color ~ '^#[0-9a-f]{6}$'),
    ADD COLUMN avatar_image      BYTEA          -- 写真（JPEG。画面で正方形・小さくしてから送る。200KB まで）
        CHECK (octet_length(avatar_image) <= 200000),
    ADD COLUMN avatar_updated_at TIMESTAMPTZ,   -- アイコンを変えた日時
    -- 絵文字と色はセットで決める。写真と絵文字はどちらか一方だけ
    ADD CONSTRAINT users_avatar_check CHECK (
        (avatar_emoji IS NULL) = (avatar_color IS NULL)
        AND NOT (avatar_emoji IS NOT NULL AND avatar_image IS NOT NULL)
    );
