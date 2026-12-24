package com.mobileapp.backend.transfer;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * 履歴の読み取り（transfers と users、割り勘のイベント名をつなぐので SQL で書く）。
 * 送った・受け取ったの両方を、新しい順に返す。
 */
@Repository
public class TransferHistoryRepository {

    private static final String HISTORY_QUERY = """
            SELECT t.id,
                   CASE WHEN t.sender_id = :userId THEN 'SENT' ELSE 'RECEIVED' END AS direction,
                   partner.display_name AS partner_name,
                   partner.user_code AS partner_user_code,
                   t.amount,
                   t.created_at,
                   s.title AS event_name,
                   t.memo
            FROM transfers t
            JOIN users partner
              ON partner.id = CASE WHEN t.sender_id = :userId THEN t.receiver_id ELSE t.sender_id END
            LEFT JOIN payment_requests p ON p.transfer_id = t.id
            LEFT JOIN split_payment_requests sp ON sp.payment_request_id = p.id
            LEFT JOIN splits s ON s.id = sp.split_id
            WHERE (t.sender_id = :userId OR t.receiver_id = :userId)
              AND t.status = 'COMPLETED'
            ORDER BY t.created_at DESC, t.id DESC
            """;

    /** 取引したことがある相手（送った・受け取ったのどちらでも）。最近取引した順 */
    private static final String PARTNERS_QUERY = """
            SELECT partner.user_code, partner.display_name
            FROM transfers t
            JOIN users partner
              ON partner.id = CASE WHEN t.sender_id = :userId THEN t.receiver_id ELSE t.sender_id END
            WHERE (t.sender_id = :userId OR t.receiver_id = :userId)
              AND t.status = 'COMPLETED'
            GROUP BY partner.id, partner.user_code, partner.display_name
            ORDER BY MAX(t.created_at) DESC
            LIMIT :limit
            """;

    private final NamedParameterJdbcTemplate jdbcTemplate;

    public TransferHistoryRepository(NamedParameterJdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<TransferHistoryItem> findByUserId(long userId) {
        return jdbcTemplate.query(HISTORY_QUERY, Map.of("userId", userId), (rs, i) ->
                new TransferHistoryItem(
                        rs.getLong("id"),
                        rs.getString("direction"),
                        rs.getString("partner_name"),
                        rs.getString("partner_user_code"),
                        rs.getLong("amount"),
                        rs.getObject("created_at", OffsetDateTime.class),
                        rs.getString("event_name"),
                        rs.getString("memo")));
    }

    /** 取引したことがある相手を、最近取引した順に最大 limit 人返す（送金画面の「取引した相手」）。 */
    public List<RecipientResponse> findPartners(long userId, int limit) {
        return jdbcTemplate.query(PARTNERS_QUERY, Map.of("userId", userId, "limit", limit), (rs, i) ->
                new RecipientResponse(rs.getString("user_code"), rs.getString("display_name")));
    }
}
