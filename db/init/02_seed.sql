-- デモ用の初期データ

INSERT INTO users (user_code, display_name) VALUES
    ('alice', 'Alice'),
    ('bob',   'Bob'),
    ('carol', 'Carol');

INSERT INTO accounts (user_id, balance)
SELECT id, 10000 FROM users;
