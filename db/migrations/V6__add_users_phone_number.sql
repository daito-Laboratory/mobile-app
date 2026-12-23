-- 電話番号を足す。数字だけで保存する（ハイフンなし、0から始まる10〜11桁）。同じ番号は2人に登録できない
-- すでにいる利用者は空（NULL）のまま。設定画面から登録できる（新規登録では必須にするのは API 側で行う）
ALTER TABLE users
    ADD COLUMN phone_number VARCHAR(11) UNIQUE
        CHECK (phone_number ~ '^0[0-9]{9,10}$');
