package com.mobileapp.backend.notification;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * notifications テーブルの読み書き。
 * 一覧は送金（transfers）と送り主（users）をつなぐので SQL で書く。
 */
@Repository
public class NotificationRepository {

    private static final String INSERT_TRANSFER_RECEIVED = """
            INSERT INTO notifications (user_id, type, transfer_id)
            VALUES (:userId, 'TRANSFER_RECEIVED', :transferId)
            """;

    private static final String LIST_QUERY = """
            SELECT n.id,
                   n.type,
                   sender.user_code    AS sender_user_code,
                   sender.display_name AS sender_display_name,
                   t.amount,
                   n.read_at IS NOT NULL AS is_read,
                   n.created_at
            FROM notifications n
            JOIN transfers t   ON t.id = n.transfer_id
            JOIN users sender  ON sender.id = t.sender_id
            WHERE n.user_id = :userId
            ORDER BY n.created_at DESC, n.id DESC
            LIMIT :limit
            """;

    private static final String COUNT_UNREAD = """
            SELECT COUNT(*) FROM notifications WHERE user_id = :userId AND read_at IS NULL
            """;

    private static final String MARK_ALL_READ = """
            UPDATE notifications SET read_at = :now WHERE user_id = :userId AND read_at IS NULL
            """;

    private final NamedParameterJdbcTemplate jdbcTemplate;

    public NotificationRepository(NamedParameterJdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /** 「送金を受け取った」お知らせを1件作る。 */
    public void insertTransferReceived(long userId, long transferId) {
        jdbcTemplate.update(INSERT_TRANSFER_RECEIVED, Map.of("userId", userId, "transferId", transferId));
    }

    /** 自分宛てのお知らせを新しい順に、最大 limit 件返す。 */
    public List<NotificationItem> findByUserId(long userId, int limit) {
        return jdbcTemplate.query(LIST_QUERY, Map.of("userId", userId, "limit", limit), (rs, i) ->
                new NotificationItem(
                        rs.getLong("id"),
                        rs.getString("type"),
                        new NotificationItem.Sender(
                                rs.getString("sender_user_code"),
                                rs.getString("sender_display_name")),
                        rs.getLong("amount"),
                        rs.getBoolean("is_read"),
                        rs.getObject("created_at", OffsetDateTime.class)));
    }

    /** 未読の件数。 */
    public long countUnread(long userId) {
        Long count = jdbcTemplate.queryForObject(COUNT_UNREAD, Map.of("userId", userId), Long.class);
        return count == null ? 0 : count;
    }

    /** 自分宛ての未読をすべて既読にする。既読にした件数を返す。 */
    public int markAllRead(long userId, OffsetDateTime now) {
        return jdbcTemplate.update(MARK_ALL_READ, Map.of("userId", userId, "now", now));
    }
}
