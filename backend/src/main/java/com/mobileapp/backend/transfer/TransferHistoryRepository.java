package com.mobileapp.backend.transfer;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * 履歴の読み取り（transfers と users をつなぐので SQL で書く）。
 * 送った・受け取った送金と、まだ払われていない請求を、新しい順に返す。
 */
@Repository
public class TransferHistoryRepository {

    /**
     * 送金と、まだ払われていない請求を1つに並べる。払われた請求は送金の行になるので、二重には出ない。
     * 請求した日時は、請求と同時に作るお知らせから取る（payment_requests には日時がない）
     */
    private static final String HISTORY_QUERY = """
            SELECT h.type, h.id,
                   CASE WHEN h.payer_id = :userId THEN 'SENT' ELSE 'RECEIVED' END AS direction,
                   partner.display_name AS partner_name,
                   partner.user_code AS partner_user_code,
                   h.amount, h.created_at, h.request_status,
                   s.title AS event_name
            FROM (
                SELECT 'TRANSFER' AS type, t.id, t.sender_id AS payer_id, t.receiver_id, t.amount, t.created_at,
                       CASE WHEN p.id IS NOT NULL THEN 'PAID' END AS request_status, p.id AS payment_request_id
                FROM transfers t
                LEFT JOIN payment_requests p ON p.transfer_id = t.id
                WHERE (t.sender_id = :userId OR t.receiver_id = :userId) AND t.status = 'COMPLETED'
                UNION ALL
                SELECT 'REQUEST', p.id, p.payer_id, p.requester_id, p.amount, n.created_at, 'UNPAID', p.id
                FROM payment_requests p
                LEFT JOIN notifications n ON n.payment_request_id = p.id
                WHERE (p.payer_id = :userId OR p.requester_id = :userId) AND p.transfer_id IS NULL
            ) h
            JOIN users partner
              ON partner.id = CASE WHEN h.payer_id = :userId THEN h.receiver_id ELSE h.payer_id END
            LEFT JOIN split_payment_requests sp ON sp.payment_request_id = h.payment_request_id
            LEFT JOIN splits s ON s.id = sp.split_id
            ORDER BY h.created_at DESC NULLS LAST, h.type, h.id DESC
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
                        rs.getString("type"),
                        rs.getLong("id"),
                        rs.getString("direction"),
                        rs.getString("partner_name"),
                        rs.getString("partner_user_code"),
                        rs.getLong("amount"),
                        rs.getObject("created_at", OffsetDateTime.class),
                        rs.getString("request_status"),
                        rs.getString("event_name")));
    }

    /** 取引したことがある相手を、最近取引した順に最大 limit 人返す（送金画面の「取引した相手」）。 */
    public List<RecipientResponse> findPartners(long userId, int limit) {
        return jdbcTemplate.query(PARTNERS_QUERY, Map.of("userId", userId, "limit", limit), (rs, i) ->
                new RecipientResponse(rs.getString("user_code"), rs.getString("display_name")));
    }
}
