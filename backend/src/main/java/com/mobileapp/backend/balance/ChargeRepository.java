package com.mobileapp.backend.balance;

import java.time.OffsetDateTime;
import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** charges テーブル（チャージの記録）の読み書き。 */
@Repository
public class ChargeRepository {

    private final JdbcTemplate jdbc;

    public ChargeRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** チャージを1回分記録する。 */
    public void insert(long userId, long amount, long balanceAfter) {
        jdbc.update("INSERT INTO charges (user_id, amount, balance_after) VALUES (?, ?, ?)",
                userId, amount, balanceAfter);
    }

    /** この利用者のチャージを新しい順に返す。 */
    public List<ChargeHistoryItem> findByUserId(long userId) {
        return jdbc.query("""
                SELECT id, amount, balance_after, created_at FROM charges
                WHERE user_id = ? ORDER BY id DESC
                """, (rs, i) -> new ChargeHistoryItem(rs.getLong("id"), rs.getLong("amount"),
                rs.getLong("balance_after"), rs.getObject("created_at", OffsetDateTime.class)), userId);
    }
}
