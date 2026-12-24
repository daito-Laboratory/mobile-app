package com.mobileapp.backend.paymentlink;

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

    public void savePayment(long linkId, long payerId, long transferId) {
        jdbc.update("INSERT INTO payment_link_payments (link_id, payer_id, transfer_id) VALUES (?, ?, ?)",
                linkId, payerId, transferId);
    }
}
