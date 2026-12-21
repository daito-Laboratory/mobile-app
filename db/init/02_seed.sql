-- デモ用の初期データ

INSERT INTO users (user_code, display_name) VALUES
    ('alice', 'Alice'),
    ('bob',   'Bob'),
    ('carol', 'Carol');

INSERT INTO accounts (user_id, balance)
SELECT id, 10000 FROM users;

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
