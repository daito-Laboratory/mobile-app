package com.mobileapp.backend.groups;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.stereotype.Repository;

@Repository
public class GroupRepository {
    private final JdbcTemplate jdbc;

    public GroupRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<GroupResponse> list(long user) {
        var groups = new LinkedHashMap<Long, GroupResponse>();
        jdbc.query("""
                SELECT g.id, g.name, u.user_code, u.display_name, m.can_invite,
                       m.user_id = g.owner_id AS is_owner, m.user_id = ? AS is_self
                FROM group_members me
                JOIN user_groups g ON g.id = me.group_id
                JOIN group_members m ON m.group_id = g.id
                JOIN users u ON u.id = m.user_id
                WHERE me.user_id = ? ORDER BY g.id DESC, m.id
                """, (RowCallbackHandler) rs -> {
            String name = rs.getString("name");
            var group = groups.computeIfAbsent(rs.getLong("id"),
                    id -> new GroupResponse(id, name, new ArrayList<>()));
            boolean owner = rs.getBoolean("is_owner");
            group.members().add(new GroupResponse.Member(rs.getString("user_code"),
                    rs.getString("display_name"), owner, rs.getBoolean("is_self"),
                    owner || rs.getBoolean("can_invite")));
        }, user, user);
        return List.copyOf(groups.values());
    }

    public long create(String name, long owner) {
        return jdbc.queryForObject("INSERT INTO user_groups (name, owner_id) VALUES (?, ?) RETURNING id",
                Long.class, name, owner);
    }

    // ロック待ちの間に参加者や権限が変わるため、取得後に別のSQLで所属を確認する。
    public Optional<Long> lockOwner(long group) {
        return jdbc.queryForList("SELECT owner_id FROM user_groups WHERE id = ? FOR UPDATE",
                Long.class, group).stream().findFirst();
    }

    public Optional<Boolean> permission(long group, long user) {
        return jdbc.queryForList("SELECT can_invite FROM group_members WHERE group_id = ? AND user_id = ?",
                Boolean.class, group, user).stream().findFirst();
    }

    public boolean add(long group, long user) {
        return jdbc.update("""
                INSERT INTO group_members (group_id, user_id) VALUES (?, ?)
                ON CONFLICT (group_id, user_id) DO NOTHING
                """, group, user) == 1;
    }

    public boolean setPermission(long group, long user, boolean enabled) {
        return jdbc.update("UPDATE group_members SET can_invite = ? WHERE group_id = ? AND user_id = ?",
                enabled, group, user) == 1;
    }

    public void remove(long group, long user) {
        jdbc.update("DELETE FROM group_members WHERE group_id = ? AND user_id = ?", group, user);
    }

    public void succeedOrDelete(long group) {
        int changed = jdbc.update("""
                UPDATE user_groups SET owner_id = m.user_id
                FROM (SELECT user_id FROM group_members WHERE group_id = ? ORDER BY id LIMIT 1) m
                WHERE user_groups.id = ?
                """, group, group);
        if (changed == 0) {
            jdbc.update("DELETE FROM user_groups WHERE id = ?", group);
        }
    }
}
