package com.mobileapp.backend.home;

import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * ホーム画面用の読み取り（transfers を相手ごとに数えるので SQL で書く）。
 */
@Repository
public class HomeRepository {

    private static final String FREQUENT_PARTNERS_QUERY = """
            SELECT partner.user_code, partner.display_name, COUNT(*) AS transfer_count
            FROM transfers t
            JOIN users partner
              ON partner.id = CASE WHEN t.sender_id = :userId THEN t.receiver_id ELSE t.sender_id END
            WHERE (t.sender_id = :userId OR t.receiver_id = :userId)
              AND t.status = 'COMPLETED'
            GROUP BY partner.id, partner.user_code, partner.display_name
            HAVING COUNT(*) >= 2
            ORDER BY transfer_count DESC, MAX(t.created_at) DESC
            LIMIT :limit
            """;

    private final NamedParameterJdbcTemplate jdbcTemplate;

    public HomeRepository(NamedParameterJdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /** 取引の回数が多い順（同じなら最近の順）に、最大 limit 人を返す。 */
    public List<FrequentPartner> findFrequentPartners(long userId, int limit) {
        return jdbcTemplate.query(FREQUENT_PARTNERS_QUERY, Map.of("userId", userId, "limit", limit), (rs, i) ->
                new FrequentPartner(
                        rs.getString("user_code"),
                        rs.getString("display_name"),
                        rs.getLong("transfer_count")));
    }
}
