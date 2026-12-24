package com.mobileapp.backend.paymentlink;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

/** payment_links・payment_link_payments テーブルの読み書き。 */
@Repository
public class PaymentLinkRepository {

    /** 請求リンク1件。 */
    record Link(long id, long requesterId, long amount, String memo) {
    }

    private static final RowMapper<Link> LINK_MAPPER = (rs, i) -> new Link(
            rs.getLong("id"), rs.getLong("requester_id"), rs.getLong("amount"), rs.getString("memo"));

    private final JdbcTemplate jdbc;

    public PaymentLinkRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** 請求リンクを保存して、その番号を返す。 */
    public long create(long requesterId, long amount, String memo) {
        return jdbc.queryForObject("INSERT INTO payment_links (requester_id, amount, memo) VALUES (?, ?, ?) RETURNING id",
                Long.class, requesterId, amount, memo);
    }

    public Optional<Link> find(long id) {
        return jdbc.query("SELECT id, requester_id, amount, memo FROM payment_links WHERE id = ?",
                LINK_MAPPER, id).stream().findFirst();
    }

    /** 支払いの前に行をロックする（同じ人が同時に2回払うのを防ぐ）。 */
    public Optional<Link> lock(long id) {
        return jdbc.query("SELECT id, requester_id, amount, memo FROM payment_links WHERE id = ? FOR UPDATE",
                LINK_MAPPER, id).stream().findFirst();
    }

    public boolean hasPaid(long linkId, long payerId) {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM payment_link_payments WHERE link_id = ? AND payer_id = ?)",
                Boolean.class, linkId, payerId));
    }

    /** 自分が作ったリンク1件（送った請求の一覧用）。 */
    record SentLinkRow(long id, long amount, OffsetDateTime createdAt) {
    }

    /** リンクを払った人1人（送った請求の一覧用）。 */
    record PayerRow(long linkId, String userCode, String displayName) {
    }

    // 自分が作ったリンクを新しい順に limit 件（払った人もこの範囲で取る）
    private static final String SENT_LINKS = """
            SELECT id FROM payment_links WHERE requester_id = ? ORDER BY created_at DESC, id DESC LIMIT ?
            """;

    /** 自分が作ったリンクを、新しい順に最大 limit 件返す。 */
    public List<SentLinkRow> findSent(long requesterId, int limit) {
        return jdbc.query("SELECT id, amount, created_at FROM payment_links WHERE id IN (" + SENT_LINKS + ")"
                + " ORDER BY created_at DESC, id DESC",
                (rs, i) -> new SentLinkRow(rs.getLong("id"), rs.getLong("amount"),
                        rs.getObject("created_at", OffsetDateTime.class)),
                requesterId, limit);
    }

    /** findSent と同じ範囲のリンクを払った人を、払った順に返す。 */
    public List<PayerRow> findSentPayers(long requesterId, int limit) {
        return jdbc.query("""
                SELECT pp.link_id, u.user_code, u.display_name
                FROM payment_link_payments pp
                JOIN users u ON u.id = pp.payer_id
                JOIN transfers t ON t.id = pp.transfer_id
                WHERE pp.link_id IN (""" + SENT_LINKS + """
                )
                ORDER BY t.created_at, t.id
                """,
                (rs, i) -> new PayerRow(rs.getLong("link_id"), rs.getString("user_code"),
                        rs.getString("display_name")),
                requesterId, limit);
    }

    public void savePayment(long linkId, long payerId, long transferId) {
        jdbc.update("INSERT INTO payment_link_payments (link_id, payer_id, transfer_id) VALUES (?, ?, ?)",
                linkId, payerId, transferId);
    }
}
