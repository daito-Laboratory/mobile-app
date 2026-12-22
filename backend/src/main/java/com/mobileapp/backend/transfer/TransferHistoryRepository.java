package com.mobileapp.backend.transfer;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * 履歴の読み取り（transfers と users をつなぐので SQL で書く）。
 * 送った・受け取ったの両方を、新しい順に返す。
 */
@Repository
public class TransferHistoryRepository {

    private static final String HISTORY_QUERY = """
            SELECT t.id,
                   CASE WHEN t.sender_id = :userId THEN 'SENT' ELSE 'RECEIVED' END AS direction,
                   partner.display_name AS partner_name,
                   t.amount,
                   t.created_at
            FROM transfers t
            JOIN users partner
              ON partner.id = CASE WHEN t.sender_id = :userId THEN t.receiver_id ELSE t.sender_id END
            WHERE (t.sender_id = :userId OR t.receiver_id = :userId)
              AND t.status = 'COMPLETED'
            ORDER BY t.created_at DESC, t.id DESC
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
                        rs.getLong("amount"),
                        rs.getObject("created_at", OffsetDateTime.class)));
    }
}
