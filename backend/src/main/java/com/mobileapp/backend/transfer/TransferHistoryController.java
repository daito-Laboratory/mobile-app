package com.mobileapp.backend.transfer;

import java.time.OffsetDateTime;
import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.mobileapp.backend.common.CurrentUser;

@RestController
@RequestMapping("/api/transfers")
public class TransferHistoryController {

    private static final String HISTORY_QUERY = """
            SELECT t.id,
                   CASE WHEN t.sender_id = me.id THEN 'SENT' ELSE 'RECEIVED' END AS direction,
                   CASE WHEN t.sender_id = me.id
                        THEN receiver.display_name ELSE sender.display_name END AS partner_name,
                   t.amount,
                   t.created_at
            FROM users me
            JOIN transfers t
              ON t.sender_id = me.id OR t.receiver_id = me.id
            JOIN users sender ON sender.id = t.sender_id
            JOIN users receiver ON receiver.id = t.receiver_id
            WHERE me.id = ?
              AND t.status = 'COMPLETED'
            ORDER BY t.created_at DESC, t.id DESC
            """;

    private final JdbcTemplate jdbcTemplate;
    private final CurrentUser currentUser;

    public TransferHistoryController(JdbcTemplate jdbcTemplate, CurrentUser currentUser) {
        this.jdbcTemplate = jdbcTemplate;
        this.currentUser = currentUser;
    }

    /** ログイン中の本人の履歴だけを返す（他の人の履歴は見られない）。 */
    @GetMapping
    public List<TransferHistoryItem> history() {
        return jdbcTemplate.query(HISTORY_QUERY, (resultSet, rowNumber) ->
                new TransferHistoryItem(
                        resultSet.getLong("id"),
                        resultSet.getString("direction"),
                        resultSet.getString("partner_name"),
                        resultSet.getLong("amount"),
                        resultSet.getObject("created_at", OffsetDateTime.class)),
                currentUser.id());
    }

    public record TransferHistoryItem(
            long id,
            String direction,
            String partnerName,
            long amount,
            OffsetDateTime createdAt) {
    }
}
