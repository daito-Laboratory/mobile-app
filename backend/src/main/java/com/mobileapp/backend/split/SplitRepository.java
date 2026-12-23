package com.mobileapp.backend.split;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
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
    public record SplitInfo(long id, String title, long groupId, String groupName, boolean confirmed) {}

    /** 確定したときに送った請求。from が払う人、to が受け取る人 */
    public record RequestRow(Person from, Person to, long amount, boolean paid) {}

    /** 勝負に出た人と順位（1が1位。いちばん大きい人がおごる） */
    public record PlayerRow(Person person, int place) {}

    /** 勝負の結果。players は並び順（馬の番号・ルーレットのマスの順） */
    public record GameRow(SplitGameKind kind, List<PlayerRow> players) {}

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
                SELECT s.id, s.title, COALESCE(SUM(e.amount), 0) AS total, COUNT(e.id) AS expense_count,
                       s.confirmed_at IS NOT NULL AS confirmed
                FROM splits s LEFT JOIN split_expenses e ON e.split_id = s.id
                WHERE s.group_id = ? GROUP BY s.id ORDER BY s.id DESC
                """, (rs, i) -> new SplitResponse.Summary(rs.getLong("id"), rs.getString("title"),
                rs.getLong("total"), rs.getInt("expense_count"), rs.getBoolean("confirmed")), group);
    }

    public Optional<SplitInfo> find(long split) {
        return find(split, "");
    }

    /** 割り勘の行をロックして読む。支払いの変更と確定が同時に起きても、確定した中身がずれないようにする */
    public Optional<SplitInfo> lock(long split) {
        return find(split, " FOR UPDATE OF s");
    }

    private Optional<SplitInfo> find(long split, String lock) {
        return jdbc.query("""
                SELECT s.id, s.title, g.id AS group_id, g.name AS group_name, s.confirmed_at IS NOT NULL AS confirmed
                FROM splits s JOIN user_groups g ON g.id = s.group_id WHERE s.id = ?
                """ + lock, (rs, i) -> new SplitInfo(rs.getLong("id"), rs.getString("title"),
                rs.getLong("group_id"), rs.getString("group_name"), rs.getBoolean("confirmed")), split)
                .stream().findFirst();
    }

    public void markConfirmed(long split) {
        jdbc.update("UPDATE splits SET confirmed_at = CURRENT_TIMESTAMP WHERE id = ?", split);
    }

    public void linkRequest(long split, long paymentRequest) {
        jdbc.update("INSERT INTO split_payment_requests (payment_request_id, split_id) VALUES (?, ?)",
                paymentRequest, split);
    }

    /** 確定したときに送った請求と、払われたか（送った順） */
    public List<RequestRow> requests(long split) {
        return jdbc.query("""
                SELECT f.id AS from_id, f.user_code AS from_code, f.display_name AS from_name,
                       t.id AS to_id, t.user_code AS to_code, t.display_name AS to_name,
                       p.amount, p.transfer_id IS NOT NULL AS paid
                FROM split_payment_requests sp
                JOIN payment_requests p ON p.id = sp.payment_request_id
                JOIN users f ON f.id = p.payer_id
                JOIN users t ON t.id = p.requester_id
                WHERE sp.split_id = ? ORDER BY p.id
                """, (rs, i) -> new RequestRow(
                new Person(rs.getLong("from_id"), rs.getString("from_code"), rs.getString("from_name")),
                new Person(rs.getLong("to_id"), rs.getString("to_code"), rs.getString("to_name")),
                rs.getLong("amount"), rs.getBoolean("paid")), split);
    }

    /** この人が払う・受け取る割り勘の請求（新しい順）。払い終わったものも、まだのものも返す */
    public List<SplitResponse.MyRequest> requestsOf(long user) {
        return jdbc.query("""
                SELECT p.id, p.payer_id = ? AS mine, partner.display_name, partner.user_code, p.amount,
                       p.transfer_id IS NOT NULL AS paid, g.name AS group_name, s.title, s.confirmed_at,
                       CASE WHEN m.id IS NOT NULL THEN s.id END AS split_id
                FROM split_payment_requests sp
                JOIN payment_requests p ON p.id = sp.payment_request_id
                JOIN splits s ON s.id = sp.split_id
                JOIN user_groups g ON g.id = s.group_id
                JOIN users partner ON partner.id = CASE WHEN p.payer_id = ? THEN p.requester_id ELSE p.payer_id END
                LEFT JOIN group_members m ON m.group_id = g.id AND m.user_id = ?
                WHERE p.payer_id = ? OR p.requester_id = ?
                ORDER BY p.id DESC
                """, (rs, i) -> new SplitResponse.MyRequest(rs.getLong("id"),
                rs.getBoolean("mine") ? "SENT" : "RECEIVED", rs.getString("display_name"), rs.getString("user_code"),
                rs.getLong("amount"), rs.getBoolean("paid"), rs.getString("group_name"), rs.getString("title"),
                rs.getObject("confirmed_at", OffsetDateTime.class), rs.getObject("split_id", Long.class)),
                user, user, user, user, user);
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

    public boolean hasGame(long expense) {
        return !jdbc.queryForList("SELECT 1 FROM split_games WHERE expense_id = ?", Integer.class, expense).isEmpty();
    }

    /** 割り勘の中の勝負の結果（支払いの番号ごと） */
    public Map<Long, GameRow> games(long split) {
        var rows = new LinkedHashMap<Long, GameRow>();
        jdbc.query("""
                SELECT g.expense_id, g.kind, gp.place, u.id AS user_id, u.user_code, u.display_name
                FROM split_games g
                JOIN split_expenses e ON e.id = g.expense_id
                JOIN split_game_players gp ON gp.expense_id = g.expense_id
                JOIN users u ON u.id = gp.user_id
                WHERE e.split_id = ? ORDER BY g.expense_id, gp.lane
                """, (RowCallbackHandler) rs -> {
            var kind = SplitGameKind.valueOf(rs.getString("kind"));
            rows.computeIfAbsent(rs.getLong("expense_id"), id -> new GameRow(kind, new ArrayList<>()))
                    .players().add(new PlayerRow(new Person(rs.getLong("user_id"), rs.getString("user_code"),
                            rs.getString("display_name")), rs.getInt("place")));
        }, split);
        return rows;
    }

    public void addGame(long expense, SplitGameKind kind, long user) {
        jdbc.update("INSERT INTO split_games (expense_id, kind, started_by) VALUES (?, ?, ?)",
                expense, kind.name(), user);
    }

    public void addPlayer(long expense, long user, int lane, int place) {
        jdbc.update("INSERT INTO split_game_players (expense_id, user_id, lane, place) VALUES (?, ?, ?, ?)",
                expense, user, lane, place);
    }

    public boolean deleteExpense(long split, long expense) {
        return jdbc.update("DELETE FROM split_expenses WHERE id = ? AND split_id = ?", expense, split) == 1;
    }
}
