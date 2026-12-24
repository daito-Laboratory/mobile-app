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

    private static final String COLUMNS = "id, user_code, display_name, password_hash, phone_number";

    private static final RowMapper<UserAccount> MAPPER = (rs, i) -> new UserAccount(
            rs.getLong("id"), rs.getString("user_code"), rs.getString("display_name"), rs.getString("password_hash"),
            rs.getString("phone_number"));

    private final JdbcTemplate jdbcTemplate;

    public UserRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Optional<UserAccount> findById(long id) {
        return jdbcTemplate.query(
                "SELECT " + COLUMNS + " FROM users WHERE id = ?", MAPPER, id)
                .stream().findFirst();
    }

    public Optional<UserAccount> findByUserCode(String userCode) {
        return jdbcTemplate.query(
                "SELECT " + COLUMNS + " FROM users WHERE user_code = ?", MAPPER, userCode)
                .stream().findFirst();
    }

    /** 電話番号（数字だけ）で探す。 */
    public Optional<UserAccount> findByPhoneNumber(String phoneNumber) {
        return jdbcTemplate.query(
                "SELECT " + COLUMNS + " FROM users WHERE phone_number = ?", MAPPER, phoneNumber)
                .stream().findFirst();
    }

    /** その電話番号を、ほかの人（excludedUserId 以外）が使っているか。 */
    public boolean phoneNumberUsedByOthers(String phoneNumber, long excludedUserId) {
        Boolean used = jdbcTemplate.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM users WHERE phone_number = ? AND id <> ?)",
                Boolean.class, phoneNumber, excludedUserId);
        return Boolean.TRUE.equals(used);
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
     * 電話番号が既に使われていたときは DuplicateKeyException になる（呼ぶ側で事前に確かめておく）。
     */
    public Optional<Long> insertIfAbsent(String userCode, String displayName, String passwordHash, String phoneNumber) {
        return jdbcTemplate.query("""
                INSERT INTO users (user_code, display_name, password_hash, phone_number)
                VALUES (?, ?, ?, ?)
                ON CONFLICT (user_code) DO NOTHING
                RETURNING id
                """, (rs, i) -> rs.getLong("id"), userCode, displayName, passwordHash, phoneNumber)
                .stream().findFirst();
    }

    /** 残高0円の口座を作る（作らないと残高画面が 404 になる）。 */
    public void insertAccount(long userId) {
        jdbcTemplate.update("INSERT INTO accounts (user_id) VALUES (?)", userId);
    }

    public boolean updatePhoneNumber(long id, String phoneNumber) {
        return jdbcTemplate.update(
                "UPDATE users SET phone_number = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                phoneNumber, id) > 0;
    }

    public boolean updateDisplayName(long id, String displayName) {
        return jdbcTemplate.update(
                "UPDATE users SET display_name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                displayName, id) > 0;
    }

    /** パスワードを変える（再設定）。 */
    public boolean updatePasswordHash(long id, String passwordHash) {
        return jdbcTemplate.update(
                "UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                passwordHash, id) > 0;
    }
}
