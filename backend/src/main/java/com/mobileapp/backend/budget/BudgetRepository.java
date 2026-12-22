package com.mobileapp.backend.budget;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

/**
 * budgets・expenses テーブルの読み書きと、transfers の集計（読み取りだけ）。
 * 期間はどれも「from 以上、to 未満」。
 */
@Repository
public class BudgetRepository {

    private static final RowMapper<Expense> EXPENSE_MAPPER = (rs, i) -> new Expense(
            rs.getLong("id"),
            ExpenseCategory.valueOf(rs.getString("category")),
            rs.getLong("amount"),
            rs.getObject("spent_on", LocalDate.class));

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

    /** 期間内に送った金額の合計（受け取った分は数えない）。 */
    public long sumSentTransfers(long userId, OffsetDateTime from, OffsetDateTime to) {
        return jdbcTemplate.queryForObject("""
                SELECT COALESCE(SUM(amount), 0)
                FROM transfers
                WHERE sender_id = ? AND status = 'COMPLETED' AND created_at >= ? AND created_at < ?
                """, Long.class, userId, from, to);
    }

    /** 期間内に記録した支出の合計（種類ごと）。 */
    public long sumExpenses(long userId, ExpenseCategory category, LocalDate from, LocalDate to) {
        return jdbcTemplate.queryForObject("""
                SELECT COALESCE(SUM(amount), 0)
                FROM expenses
                WHERE user_id = ? AND category = ? AND spent_on >= ? AND spent_on < ?
                """, Long.class, userId, category.name(), from, to);
    }

    /** 期間内に記録した支出（新しい順）。 */
    public List<Expense> findExpenses(long userId, LocalDate from, LocalDate to) {
        return jdbcTemplate.query("""
                SELECT id, category, amount, spent_on
                FROM expenses
                WHERE user_id = ? AND spent_on >= ? AND spent_on < ?
                ORDER BY spent_on DESC, id DESC
                """, EXPENSE_MAPPER, userId, from, to);
    }

    public Expense insertExpense(long userId, ExpenseCategory category, long amount, LocalDate spentOn) {
        return jdbcTemplate.queryForObject("""
                INSERT INTO expenses (user_id, category, amount, spent_on)
                VALUES (?, ?, ?, ?)
                RETURNING id, category, amount, spent_on
                """, EXPENSE_MAPPER, userId, category.name(), amount, spentOn);
    }

    /** 自分の記録だけを消す。消せたら true（ほかの人の記録や、ない ID なら false）。 */
    public boolean deleteExpense(long userId, long expenseId) {
        return jdbcTemplate.update("DELETE FROM expenses WHERE id = ? AND user_id = ?", expenseId, userId) > 0;
    }
}
