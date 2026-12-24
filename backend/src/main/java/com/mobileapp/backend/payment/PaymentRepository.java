package com.mobileapp.backend.payment;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PaymentRepository {
    private final JdbcTemplate jdbc;

    public PaymentRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** 請求を保存して id を返す。同じ requestId の再送なら保存せず、空を返す。 */
    public Optional<Long> create(long requester, long payer, PaymentRequest request) {
        return create(requester, payer, request.amount().longValueExact(), request.requestId());
    }

    /** 金額を円の整数で渡す形（割り勘の確定から使う）。同じ requestId の再送なら空を返す。 */
    public Optional<Long> create(long requester, long payer, long amount, UUID requestId) {
        return jdbc.query("""
                INSERT INTO payment_requests (requester_id, payer_id, amount, request_id)
                VALUES (?, ?, ?, ?) ON CONFLICT (requester_id, request_id) DO NOTHING
                RETURNING id
                """, (rs, i) -> rs.getLong("id"), requester, payer, amount, requestId).stream().findFirst();
    }

    public List<PaymentResponse> pending(long payer) {
        return jdbc.query("""
                SELECT p.id, u.user_code, u.display_name, p.amount
                FROM payment_requests p JOIN users u ON u.id = p.requester_id
                WHERE p.payer_id = ? AND p.transfer_id IS NULL ORDER BY p.id DESC
                """, (rs, i) -> new PaymentResponse(rs.getLong("id"), rs.getString("user_code"),
                        rs.getString("display_name"), rs.getLong("amount")), payer);
    }

    record Bill(long requester, long amount, boolean paid) {}

    public Optional<Bill> lock(long id, long payer) {
        return jdbc.query("""
                SELECT requester_id, amount, transfer_id IS NOT NULL AS paid
                FROM payment_requests WHERE id = ? AND payer_id = ? FOR UPDATE
                """, (rs, i) -> new Bill(rs.getLong("requester_id"), rs.getLong("amount"),
                        rs.getBoolean("paid")), id, payer).stream().findFirst();
    }

    /** 請求をロックして、支払い済みかを返す。 */
    public boolean lockPaid(long id) {
        return jdbc.queryForObject("SELECT transfer_id IS NOT NULL FROM payment_requests WHERE id = ? FOR UPDATE",
                Boolean.class, id);
    }

    public void delete(long id) {
        jdbc.update("DELETE FROM payment_requests WHERE id = ?", id);
    }

    public void markPaid(long id, long transferId) {
        jdbc.update("UPDATE payment_requests SET transfer_id = ? WHERE id = ?", transferId, id);
    }
}
