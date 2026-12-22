package com.mobileapp.backend.payment;

import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class PaymentLinkRepository {

    /** payment_links の1行。payer は支払った人（未払いなら null）。 */
    public record PaymentLink(long id, String token, long requester, long amount, Long payer) {
    }

    private static final String SELECT = """
            SELECT l.id, l.token, l.requester_id, l.amount, t.sender_id AS payer_id
            FROM payment_links l LEFT JOIN transfers t ON t.id = l.transfer_id
            """;

    private static final RowMapper<PaymentLink> ROW = (rs, i) -> new PaymentLink(
            rs.getLong("id"), rs.getString("token"), rs.getLong("requester_id"), rs.getLong("amount"),
            rs.getObject("payer_id", Long.class));

    private final JdbcTemplate jdbc;

    public PaymentLinkRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** 同じ請求者の同じ requestId が登録済みなら何もしない。 */
    public void create(String token, long requester, long amount, UUID requestId) {
        jdbc.update("""
                INSERT INTO payment_links (token, requester_id, amount, request_id)
                VALUES (?, ?, ?, ?) ON CONFLICT (requester_id, request_id) DO NOTHING
                """, token, requester, amount, requestId);
    }

    public Optional<PaymentLink> findByRequestId(long requester, UUID requestId) {
        return jdbc.query(SELECT + "WHERE l.requester_id = ? AND l.request_id = ?", ROW, requester, requestId)
                .stream().findFirst();
    }

    public Optional<PaymentLink> findByToken(String token) {
        return jdbc.query(SELECT + "WHERE l.token = ?", ROW, token).stream().findFirst();
    }

    /** 支払いの間、ほかの人が同じリンクで支払えないように行をロックする。 */
    public void lock(String token) {
        jdbc.queryForList("SELECT id FROM payment_links WHERE token = ? FOR UPDATE", token);
    }

    public void markPaid(long id, long transferId) {
        jdbc.update("UPDATE payment_links SET transfer_id = ? WHERE id = ?", transferId, id);
    }
}
