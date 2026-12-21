-- デモ用の初期データ

-- デモユーザーのパスワードは3人とも「password123」（下のハッシュは BCrypt）
INSERT INTO users (user_code, display_name, password_hash) VALUES
    ('alice', 'Alice', '$2b$10$50Y0NkaldqfGARrMPciDSOE3f9KYXL3Py5MMpaKz7XPJSHyuog6Ze'),
    ('bob',   'Bob',   '$2b$10$50Y0NkaldqfGARrMPciDSOE3f9KYXL3Py5MMpaKz7XPJSHyuog6Ze'),
    ('carol', 'Carol', '$2b$10$50Y0NkaldqfGARrMPciDSOE3f9KYXL3Py5MMpaKz7XPJSHyuog6Ze');

INSERT INTO accounts (user_id, balance)
SELECT id, 10000 FROM users;
