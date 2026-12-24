package com.mobileapp.backend.notification;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * notifications テーブルの読み書き。
 * 一覧は送金（transfers）・請求（payment_requests）・グループ（user_groups）と、送り主（users）をつなぐので SQL で書く。
 */
@Repository
public class NotificationRepository {

    private static final String INSERT_TRANSFER_RECEIVED = """
            INSERT INTO notifications (user_id, type, transfer_id)
            VALUES (:userId, 'TRANSFER_RECEIVED', :transferId)
            """;

    private static final String INSERT_PAYMENT_REQUESTED = """
            INSERT INTO notifications (user_id, type, payment_request_id)
            VALUES (:userId, 'PAYMENT_REQUESTED', :paymentRequestId)
            """;

    private static final String INSERT_GROUP_ADDED = """
            INSERT INTO notifications (user_id, type, group_id, added_by)
            VALUES (:userId, 'GROUP_ADDED', :groupId, :addedBy)
            """;

    private static final String LIST_QUERY = """
            SELECT n.id,
                   n.type,
                   sender.user_code    AS sender_user_code,
                   sender.display_name AS sender_display_name,
                   COALESCE(t.amount, p.amount) AS amount,
                   n.read_at IS NOT NULL AS is_read,
                   n.created_at,
                   p.id AS payment_request_id,
                   p.transfer_id IS NOT NULL AS is_paid,
                   g.id   AS group_id,
                   g.name AS group_name,
                   m.id IS NOT NULL AS is_joined,
                   t.memo
            FROM notifications n
            LEFT JOIN transfers t        ON t.id = n.transfer_id
            LEFT JOIN payment_requests p ON p.id = n.payment_request_id OR p.transfer_id = n.transfer_id
            LEFT JOIN user_groups g      ON g.id = n.group_id
            LEFT JOIN group_members m    ON m.group_id = n.group_id AND m.user_id = n.user_id
            JOIN users sender            ON sender.id = COALESCE(t.sender_id, p.requester_id, n.added_by)
            WHERE n.user_id = :userId
            ORDER BY n.created_at DESC, n.id DESC
            LIMIT :limit
            """;

    private static final String COUNT_UNREAD = """
            SELECT COUNT(*) FROM notifications WHERE user_id = :userId AND read_at IS NULL
            """;

    // 押しても先へ進めないお知らせ（未払いの請求と、参加中のグループ以外）。一覧で読めば済むので、開いたときに既読にする
    private static final String MARK_READ_WITHOUT_LINK = """
            UPDATE notifications n SET read_at = :now
            WHERE n.user_id = :userId AND n.read_at IS NULL
              AND NOT (n.type = 'PAYMENT_REQUESTED' AND EXISTS (
                    SELECT 1 FROM payment_requests p WHERE p.id = n.payment_request_id AND p.transfer_id IS NULL))
              AND NOT (n.type = 'GROUP_ADDED' AND EXISTS (
                    SELECT 1 FROM group_members m WHERE m.group_id = n.group_id AND m.user_id = n.user_id))
            """;

    // 既読のものは日時を変えない（2回押しても、最初に読んだ日時のまま）
    private static final String MARK_READ = """
            UPDATE notifications SET read_at = COALESCE(read_at, :now) WHERE id = :id AND user_id = :userId
            """;

    private static final String MARK_PAYMENT_REQUEST_READ = """
            UPDATE notifications SET read_at = :now
            WHERE user_id = :userId AND payment_request_id = :paymentRequestId AND read_at IS NULL
            """;

    private final NamedParameterJdbcTemplate jdbcTemplate;

    public NotificationRepository(NamedParameterJdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /** 「送金を受け取った」お知らせを1件作る。 */
    public void insertTransferReceived(long userId, long transferId) {
        jdbcTemplate.update(INSERT_TRANSFER_RECEIVED, Map.of("userId", userId, "transferId", transferId));
    }

    /** 「請求が届いた」お知らせを1件作る。 */
    public void insertPaymentRequested(long userId, long paymentRequestId) {
        jdbcTemplate.update(INSERT_PAYMENT_REQUESTED,
                Map.of("userId", userId, "paymentRequestId", paymentRequestId));
    }

    /** 取り消された請求のお知らせを消す。 */
    public void deletePaymentRequested(long paymentRequestId) {
        jdbcTemplate.update("DELETE FROM notifications WHERE payment_request_id = :paymentRequestId",
                Map.of("paymentRequestId", paymentRequestId));
    }

    /** 「グループに追加された」お知らせを1件作る。 */
    public void insertGroupAdded(long userId, long groupId, long addedBy) {
        jdbcTemplate.update(INSERT_GROUP_ADDED,
                Map.of("userId", userId, "groupId", groupId, "addedBy", addedBy));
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
                        rs.getObject("amount", Long.class),
                        rs.getBoolean("is_read"),
                        rs.getObject("created_at", OffsetDateTime.class),
                        toPaymentRequest(rs),
                        toGroup(rs),
                        rs.getString("memo")));
    }

    /** 届いた請求のお知らせを既読にする。 */
    public void markPaymentRequestRead(long userId, long paymentRequestId, OffsetDateTime now) {
        jdbcTemplate.update(MARK_PAYMENT_REQUEST_READ,
                Map.of("userId", userId, "paymentRequestId", paymentRequestId, "now", now));
    }

    private static NotificationItem.PaymentRequestInfo toPaymentRequest(ResultSet rs) throws SQLException {
        long id = rs.getLong("payment_request_id");
        return rs.wasNull() ? null : new NotificationItem.PaymentRequestInfo(id, rs.getBoolean("is_paid"));
    }

    private static NotificationItem.GroupInfo toGroup(ResultSet rs) throws SQLException {
        long id = rs.getLong("group_id");
        return rs.wasNull() ? null
                : new NotificationItem.GroupInfo(id, rs.getString("group_name"), rs.getBoolean("is_joined"));
    }

    /** 未読の件数。 */
    public long countUnread(long userId) {
        Long count = jdbcTemplate.queryForObject(COUNT_UNREAD, Map.of("userId", userId), Long.class);
        return count == null ? 0 : count;
    }

    /** 自分宛ての未読のうち、押しても先へ進めないものを既読にする。既読にした件数を返す。 */
    public int markReadWithoutLink(long userId, OffsetDateTime now) {
        return jdbcTemplate.update(MARK_READ_WITHOUT_LINK, Map.of("userId", userId, "now", now));
    }

    /** 自分宛てのお知らせを1件既読にする。自分宛てのお知らせがなければ false。 */
    public boolean markRead(long userId, long id, OffsetDateTime now) {
        return jdbcTemplate.update(MARK_READ, Map.of("userId", userId, "id", id, "now", now)) > 0;
    }
}
