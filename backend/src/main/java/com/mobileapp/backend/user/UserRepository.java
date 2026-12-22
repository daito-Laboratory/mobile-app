package com.mobileapp.backend.user;

import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

/** users テーブル（と、登録時に作る口座）の読み書き。 */
@Repository
public class UserRepository {

    private static final int MAX_USER_CODE_SUGGESTIONS = 10;

    private static final RowMapper<UserAccount> MAPPER = (rs, i) -> new UserAccount(
            rs.getLong("id"), rs.getString("user_code"), rs.getString("display_name"), rs.getString("password_hash"));

    private final JdbcTemplate jdbcTemplate;

    public UserRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Optional<UserAccount> findById(long id) {
        return jdbcTemplate.query(
                "SELECT id, user_code, display_name, password_hash FROM users WHERE id = ?", MAPPER, id)
                .stream().findFirst();
    }

    public Optional<UserAccount> findByUserCode(String userCode) {
        return jdbcTemplate.query(
                "SELECT id, user_code, display_name, password_hash FROM users WHERE user_code = ?", MAPPER, userCode)
                .stream().findFirst();
    }

    public List<UserProfile> findByUserCodePrefix(String prefix, long excludedUserId) {
        return jdbcTemplate.query("""
                SELECT id, user_code, display_name
                FROM users
                WHERE id <> ?
                  AND LEFT(user_code, CHAR_LENGTH(?)) = ?
                ORDER BY user_code
                LIMIT ?
                """,
                (rs, rowNumber) -> new UserProfile(
                        rs.getLong("id"), rs.getString("user_code"), rs.getString("display_name")),
                excludedUserId, prefix, prefix, MAX_USER_CODE_SUGGESTIONS);
    }

    /**
     * ユーザーを登録する。user_code が既に使われていたら登録せず empty を返す
     * （例外にしないのは、トランザクションの途中で失敗すると同じトランザクションで続けられなくなるため）。
     */
    public Optional<Long> insertIfAbsent(String userCode, String displayName, String passwordHash) {
        return jdbcTemplate.query("""
                INSERT INTO users (user_code, display_name, password_hash)
                VALUES (?, ?, ?)
                ON CONFLICT (user_code) DO NOTHING
                RETURNING id
                """, (rs, i) -> rs.getLong("id"), userCode, displayName, passwordHash)
                .stream().findFirst();
    }

    /** 残高0円の口座を作る（作らないと残高画面が 404 になる）。 */
    public void insertAccount(long userId) {
        jdbcTemplate.update("INSERT INTO accounts (user_id) VALUES (?)", userId);
    }

    public boolean updateDisplayName(long id, String displayName) {
        return jdbcTemplate.update(
                "UPDATE users SET display_name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                displayName, id) > 0;
    }
}
