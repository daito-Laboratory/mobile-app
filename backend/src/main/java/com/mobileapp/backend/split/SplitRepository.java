package com.mobileapp.backend.split;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.stereotype.Repository;

@Repository
public class SplitRepository {
    private final JdbcTemplate jdbc;

    public SplitRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** 人（中では users.id を使い、外に出すときは userCode と displayName にする） */
    public record Person(long id, String userCode, String displayName) {}

    /** 割り勘と、それが入っているグループ */
    public record SplitInfo(long id, String title, long groupId, String groupName) {}

    public record ExpenseRow(long id, String purpose, long amount, Person payer, List<Person> participants) {}

    /** グループの今のメンバー（参加順） */
    public List<Person> members(long group) {
        return jdbc.query("""
                SELECT u.id, u.user_code, u.display_name
                FROM group_members m JOIN users u ON u.id = m.user_id
                WHERE m.group_id = ? ORDER BY m.id
                """, (rs, i) -> new Person(rs.getLong("id"), rs.getString("user_code"),
                rs.getString("display_name")), group);
    }

    public boolean isMember(long group, long user) {
        return !jdbc.queryForList("SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?",
                Integer.class, group, user).isEmpty();
    }

    public long create(long group, String title, long user) {
        return jdbc.queryForObject(
                "INSERT INTO splits (group_id, title, created_by) VALUES (?, ?, ?) RETURNING id",
                Long.class, group, title, user);
    }

    /** グループの割り勘の一覧（新しい順）。合計と支払いの件数も付ける */
    public List<SplitResponse.Summary> list(long group) {
        return jdbc.query("""
                SELECT s.id, s.title, COALESCE(SUM(e.amount), 0) AS total, COUNT(e.id) AS expense_count
                FROM splits s LEFT JOIN split_expenses e ON e.split_id = s.id
                WHERE s.group_id = ? GROUP BY s.id ORDER BY s.id DESC
                """, (rs, i) -> new SplitResponse.Summary(rs.getLong("id"), rs.getString("title"),
                rs.getLong("total"), rs.getInt("expense_count")), group);
    }

    public Optional<SplitInfo> find(long split) {
        return jdbc.query("""
                SELECT s.id, s.title, g.id AS group_id, g.name AS group_name
                FROM splits s JOIN user_groups g ON g.id = s.group_id WHERE s.id = ?
                """, (rs, i) -> new SplitInfo(rs.getLong("id"), rs.getString("title"),
                rs.getLong("group_id"), rs.getString("group_name")), split).stream().findFirst();
    }

    /** 支払いの一覧（入力した順）。割る人はグループの参加順。退会した人も名前を出す */
    public List<ExpenseRow> expenses(long split) {
        var rows = new LinkedHashMap<Long, ExpenseRow>();
        jdbc.query("""
                SELECT e.id, e.purpose, e.amount,
                       p.id AS payer_id, p.user_code AS payer_code, p.display_name AS payer_name,
                       u.id AS user_id, u.user_code, u.display_name
                FROM split_expenses e
                JOIN users p ON p.id = e.payer_id
                JOIN split_expense_members em ON em.expense_id = e.id
                JOIN users u ON u.id = em.user_id
                JOIN splits s ON s.id = e.split_id
                LEFT JOIN group_members gm ON gm.group_id = s.group_id AND gm.user_id = u.id
                WHERE e.split_id = ?
                ORDER BY e.id, gm.id NULLS LAST, u.id
                """, (RowCallbackHandler) rs -> {
            var payer = new Person(rs.getLong("payer_id"), rs.getString("payer_code"), rs.getString("payer_name"));
            String purpose = rs.getString("purpose");
            long amount = rs.getLong("amount");
            var row = rows.computeIfAbsent(rs.getLong("id"),
                    id -> new ExpenseRow(id, purpose, amount, payer, new ArrayList<>()));
            row.participants().add(new Person(rs.getLong("user_id"), rs.getString("user_code"),
                    rs.getString("display_name")));
        }, split);
        return List.copyOf(rows.values());
    }

    public long addExpense(long split, long payer, long amount, String purpose, long user) {
        return jdbc.queryForObject("""
                INSERT INTO split_expenses (split_id, payer_id, amount, purpose, created_by)
                VALUES (?, ?, ?, ?, ?) RETURNING id
                """, Long.class, split, payer, amount, purpose, user);
    }

    public void addParticipant(long expense, long user) {
        jdbc.update("INSERT INTO split_expense_members (expense_id, user_id) VALUES (?, ?)", expense, user);
    }

    /** 支払いを直す。その割り勘の支払いでなければ false */
    public boolean updateExpense(long split, long expense, long payer, long amount, String purpose) {
        return jdbc.update("UPDATE split_expenses SET payer_id = ?, amount = ?, purpose = ? WHERE id = ? AND split_id = ?",
                payer, amount, purpose, expense, split) == 1;
    }

    public void removeParticipants(long expense) {
        jdbc.update("DELETE FROM split_expense_members WHERE expense_id = ?", expense);
    }

    public boolean deleteExpense(long split, long expense) {
        return jdbc.update("DELETE FROM split_expenses WHERE id = ? AND split_id = ?", expense, split) == 1;
    }
}
