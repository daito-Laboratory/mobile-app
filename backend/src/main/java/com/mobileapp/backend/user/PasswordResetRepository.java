package com.mobileapp.backend.user;

import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** password_reset_tokens テーブルの読み書き。期限や「いま」は DB の時刻（CURRENT_TIMESTAMP）で決める。 */
@Repository
public class PasswordResetRepository {

    private final JdbcTemplate jdbcTemplate;

    public PasswordResetRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /** その人に、seconds 秒以内に作った合言葉があるか（続けて何通も送らないため）。 */
    public boolean createdWithin(long userId, int seconds) {
        Boolean recent = jdbcTemplate.queryForObject("""
                SELECT EXISTS (
                    SELECT 1 FROM password_reset_tokens
                    WHERE user_id = ? AND created_at > CURRENT_TIMESTAMP - make_interval(secs => ?)
                )
                """, Boolean.class, userId, seconds);
        return Boolean.TRUE.equals(recent);
    }

    /** その人のまだ使える合言葉を、すべて使えなくする。 */
    public void revokeAll(long userId) {
        jdbcTemplate.update(
                "UPDATE password_reset_tokens SET used_at = CURRENT_TIMESTAMP WHERE user_id = ? AND used_at IS NULL",
                userId);
    }

    /** 合言葉（のハッシュ）を保存する。minutes 分で切れる。 */
    public void insert(long userId, String tokenHash, int minutes) {
        jdbcTemplate.update("""
                INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
                VALUES (?, ?, CURRENT_TIMESTAMP + make_interval(mins => ?))
                """, userId, tokenHash, minutes);
    }

    /**
     * 合言葉を使う。まだ使っていなくて期限内なら、使ったことにして、その人の users.id を返す。使えなければ empty。
     * 1つの UPDATE で確かめて書くので、同じリンクを同時に2回押しても、使えるのは1回だけ。
     */
    public Optional<Long> consume(String tokenHash) {
        return jdbcTemplate.query("""
                UPDATE password_reset_tokens SET used_at = CURRENT_TIMESTAMP
                WHERE token_hash = ? AND used_at IS NULL AND expires_at > CURRENT_TIMESTAMP
                RETURNING user_id
                """, (rs, i) -> rs.getLong("user_id"), tokenHash)
                .stream().findFirst();
    }
}
