package com.mobileapp.backend.budget;

import java.time.OffsetDateTime;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * budgets テーブルの読み書きと、transfers の集計（読み取りだけ）。
 */
@Repository
public class BudgetRepository {

    private final JdbcTemplate jdbcTemplate;

    public BudgetRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /** 月の上限。未設定なら empty。 */
    public Optional<Long> findMonthlyLimit(long userId) {
        return jdbcTemplate.query(
                "SELECT monthly_limit FROM budgets WHERE user_id = ?", (rs, i) -> rs.getLong("monthly_limit"), userId)
                .stream().findFirst();
    }

    /** 月の上限を保存する（なければ作り、あれば上書き）。 */
    public void saveMonthlyLimit(long userId, long monthlyLimit) {
        jdbcTemplate.update("""
                INSERT INTO budgets (user_id, monthly_limit)
                VALUES (?, ?)
                ON CONFLICT (user_id)
                DO UPDATE SET monthly_limit = EXCLUDED.monthly_limit, updated_at = CURRENT_TIMESTAMP
                """, userId, monthlyLimit);
    }

    /** from 以上 to 未満の期間に送った金額の合計（受け取った分は数えない）。 */
    public long sumSentTransfers(long userId, OffsetDateTime from, OffsetDateTime to) {
        return jdbcTemplate.queryForObject("""
                SELECT COALESCE(SUM(amount), 0)
                FROM transfers
                WHERE sender_id = ? AND status = 'COMPLETED' AND created_at >= ? AND created_at < ?
                """, Long.class, userId, from, to);
    }
}
