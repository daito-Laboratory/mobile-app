package com.mobileapp.backend.payment;

import java.time.OffsetDateTime;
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
        return create(requester, payer, request.amount().longValueExact(), request.requestId(), request.memo());
    }

    /** 金額を円の整数で渡す形（割り勘の確定から使う）。同じ requestId の再送なら空を返す。 */
    public Optional<Long> create(long requester, long payer, long amount, UUID requestId) {
        return create(requester, payer, amount, requestId, null);
    }

    private Optional<Long> create(long requester, long payer, long amount, UUID requestId, String memo) {
        return jdbc.query("""
                INSERT INTO payment_requests (requester_id, payer_id, amount, request_id, memo)
                VALUES (?, ?, ?, ?, ?) ON CONFLICT (requester_id, request_id) DO NOTHING
                RETURNING id
                """, (rs, i) -> rs.getLong("id"), requester, payer, amount, requestId, memo).stream().findFirst();
    }

    // 請求した日時と、もとの割り勘（届いた請求・送った請求で共通）。
    // 日時は、記録した日時（V12 から）→ お知らせの日時（V5 から。請求と同時に作る）→ 割り勘を確定した日時、の順でわかるものを使う
    private static final String DETAIL_COLUMNS = """
            COALESCE(p.created_at, n.created_at, sp.confirmed_at) AS requested_at,
            sp.id AS split_id, sp.title AS split_title, g.name AS group_name
            """;
    private static final String DETAIL_JOINS = """
            LEFT JOIN notifications n ON n.payment_request_id = p.id
            LEFT JOIN split_payment_requests s ON s.payment_request_id = p.id
            LEFT JOIN splits sp ON sp.id = s.split_id
            LEFT JOIN user_groups g ON g.id = sp.group_id
            """;

    private static SentPaymentResponse.Split toSplit(java.sql.ResultSet rs) throws java.sql.SQLException {
        long id = rs.getLong("split_id");
        return rs.wasNull() ? null : new SentPaymentResponse.Split(id, rs.getString("split_title"), rs.getString("group_name"));
    }

    /** 自分に届いた未払いの請求を、新しい順に返す（日時のない古い請求はいちばん下）。 */
    public List<PaymentResponse> pending(long payer) {
        return jdbc.query("SELECT p.id, u.user_code, u.display_name, p.amount, p.memo, " + DETAIL_COLUMNS + """
                FROM payment_requests p JOIN users u ON u.id = p.requester_id
                """ + DETAIL_JOINS + """
                WHERE p.payer_id = ? AND p.transfer_id IS NULL
                ORDER BY requested_at DESC NULLS LAST, p.id DESC
                """, (rs, i) -> new PaymentResponse(rs.getLong("id"), rs.getString("user_code"),
                        rs.getString("display_name"), rs.getLong("amount"),
                        rs.getObject("requested_at", OffsetDateTime.class), toSplit(rs), rs.getString("memo")), payer);
    }

    /**
     * 自分が送った請求（IDで請求したものと、割り勘の確定で送ったもの）を新しい順に返す。
     * 日時のない古い請求は、いちばん下に番号の新しい順で出す。
     */
    public List<SentPaymentResponse> sent(long requester, int limit) {
        return jdbc.query("SELECT p.id, u.user_code, u.display_name, p.amount, p.transfer_id IS NOT NULL AS paid, "
                + DETAIL_COLUMNS + """
                FROM payment_requests p JOIN users u ON u.id = p.payer_id
                """ + DETAIL_JOINS + """
                WHERE p.requester_id = ?
                ORDER BY requested_at DESC NULLS LAST, p.id DESC LIMIT ?
                """, (rs, i) -> SentPaymentResponse.request(rs.getLong("id"), rs.getLong("amount"),
                        rs.getObject("requested_at", OffsetDateTime.class),
                        new SentPaymentResponse.Person(rs.getString("user_code"), rs.getString("display_name")),
                        rs.getBoolean("paid"), toSplit(rs)),
                requester, limit);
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
