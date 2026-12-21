package com.mobileapp.backend.transfer;

import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * 送金相手を users テーブルから探す（読み取りのみ）。
 *
 * users の Entity はユーザー設定機能で作るため、ここでは SQL で必要な列だけ読む。
 * ユーザー設定側に UserRepository ができたら、そちらを使う形に置き換えてよい。
 */
@Component
public class UserLookup {

    /** 送金相手として画面に出す情報。 */
    public record Recipient(long id, String userCode, String displayName) {
    }

    private final JdbcTemplate jdbcTemplate;

    public UserLookup(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Optional<Recipient> findById(long id) {
        return jdbcTemplate.query(
                "SELECT id, user_code, display_name FROM users WHERE id = ?",
                (rs, i) -> new Recipient(rs.getLong("id"), rs.getString("user_code"), rs.getString("display_name")),
                id).stream().findFirst();
    }

    public Optional<Recipient> findByUserCode(String userCode) {
        return jdbcTemplate.query(
                "SELECT id, user_code, display_name FROM users WHERE user_code = ?",
                (rs, i) -> new Recipient(rs.getLong("id"), rs.getString("user_code"), rs.getString("display_name")),
                userCode).stream().findFirst();
    }
}
