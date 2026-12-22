-- グループ名と現在の管理者（作成時は作成者）
CREATE TABLE user_groups (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(20) NOT NULL CHECK (btrim(name) <> ''),
    owner_id BIGINT NOT NULL REFERENCES users(id)
);

-- 管理者も参加者として登録。参加順は管理者の引き継ぎに使う
CREATE TABLE group_members (
    id BIGSERIAL PRIMARY KEY,
    group_id BIGINT NOT NULL REFERENCES user_groups(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id),
    can_invite BOOLEAN NOT NULL DEFAULT FALSE, -- 管理者が付与した招待権限
    UNIQUE (group_id, user_id)
);
CREATE INDEX idx_group_members_user ON group_members (user_id);
