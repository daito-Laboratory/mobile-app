-- デモ用の初期データ

-- デモユーザーのパスワードは3人とも「password123」（下のハッシュは BCrypt）
INSERT INTO users (user_code, display_name, password_hash) VALUES
    ('alice', 'Alice', '$2b$10$50Y0NkaldqfGARrMPciDSOE3f9KYXL3Py5MMpaKz7XPJSHyuog6Ze'),
    ('bob',   'Bob',   '$2b$10$50Y0NkaldqfGARrMPciDSOE3f9KYXL3Py5MMpaKz7XPJSHyuog6Ze'),
    ('carol', 'Carol', '$2b$10$50Y0NkaldqfGARrMPciDSOE3f9KYXL3Py5MMpaKz7XPJSHyuog6Ze');

INSERT INTO accounts (user_id, balance)
SELECT id, 10000 FROM users;

-- 使いすぎのデモ（alice だけ上限を設定済み。bob と carol は未設定の表示を確認できる）
INSERT INTO budgets (user_id, monthly_limit)
SELECT id, 30000 FROM users WHERE user_code = 'alice';

INSERT INTO expenses (user_id, category, amount, spent_on)
SELECT users.id, sample.category, sample.amount, (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Tokyo')::date
FROM (VALUES ('SHOPPING', 8000), ('OTHER', 4500)) AS sample(category, amount)
JOIN users ON users.user_code = 'alice';

-- 履歴画面で送受信の両方を確認できるデモ取引
-- request_id（二重送金防止用、必須・重複不可）は取引ごとにランダムな UUID を入れる
INSERT INTO transfers (sender_id, receiver_id, amount, request_id, created_at)
SELECT sender.id, receiver.id, sample.amount, gen_random_uuid(), CURRENT_TIMESTAMP - sample.sent_ago
FROM (VALUES
    ('alice', 'bob',   1200, INTERVAL '2 days'),
    ('carol', 'alice',  500, INTERVAL '1 day'),
    ('alice', 'carol',  300, INTERVAL '3 hours'),
    ('bob',   'alice', 2500, INTERVAL '1 hour')
) AS sample(sender_code, receiver_code, amount, sent_ago)
JOIN users sender ON sender.user_code = sample.sender_code
JOIN users receiver ON receiver.user_code = sample.receiver_code;

-- デモ取引の受け取り通知（受け取った人へ1件ずつ）
-- 12時間より前のものは既読、それより新しいものは未読にする（alice は未読1件・既読1件になる）
INSERT INTO notifications (user_id, transfer_id, read_at, created_at)
SELECT receiver_id,
       id,
       CASE WHEN created_at < CURRENT_TIMESTAMP - INTERVAL '12 hours' THEN created_at + INTERVAL '10 minutes' END,
       created_at
FROM transfers;
