package com.mobileapp.backend.contact;

import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/** 相手の一覧の読み取り（transfers と group_members をまとめるので SQL で書く）。 */
@Repository
public class ContactRepository {

    // 関係のない人が出ないよう、取引した相手（partners）か同じグループの人（mates）だけに絞る
    private static final String CONTACTS_QUERY = """
            WITH partners AS (
                SELECT CASE WHEN sender_id = :userId THEN receiver_id ELSE sender_id END AS user_id,
                       COUNT(*) AS transfer_count,
                       MAX(created_at) AS last_transfer_at
                FROM transfers
                WHERE (sender_id = :userId OR receiver_id = :userId)
                  AND status = 'COMPLETED'
                GROUP BY 1
            ), mates AS (
                SELECT DISTINCT mate.user_id
                FROM group_members me
                JOIN group_members mate ON mate.group_id = me.group_id
                WHERE me.user_id = :userId AND mate.user_id <> :userId
            )
            SELECT u.user_code, u.display_name
            FROM users u
            LEFT JOIN partners p ON p.user_id = u.id
            LEFT JOIN mates m ON m.user_id = u.id
            WHERE p.user_id IS NOT NULL OR m.user_id IS NOT NULL
            ORDER BY COALESCE(p.transfer_count, 0) DESC, p.last_transfer_at DESC NULLS LAST,
                     u.display_name, u.user_code
            LIMIT :limit
            """;

    private final NamedParameterJdbcTemplate jdbcTemplate;

    public ContactRepository(NamedParameterJdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /** 取引の回数が多い順（同じなら最近の順）、そのあとに取引のない同じグループの人を名前順で返す。 */
    public List<Contact> findContacts(long userId, int limit) {
        return jdbcTemplate.query(CONTACTS_QUERY, Map.of("userId", userId, "limit", limit),
                (rs, i) -> new Contact(rs.getString("user_code"), rs.getString("display_name")));
    }
}
