package com.mobileapp.backend.user;

import java.time.OffsetDateTime;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** users のアイコンの列（avatar_〜）の読み書き。 */
@Repository
public class AvatarRepository {

    private final JdbcTemplate jdbcTemplate;

    public AvatarRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /** ユーザーIDの人のアイコン。その人がいなければ empty、いても何も決めていなければ Optional.of(Optional.empty())。 */
    public Optional<Optional<Avatar>> findByUserCode(String userCode) {
        return jdbcTemplate.query("""
                SELECT avatar_emoji, avatar_color, avatar_image, avatar_updated_at
                FROM users WHERE user_code = ?
                """, (rs, i) -> {
                    String emoji = rs.getString("avatar_emoji");
                    byte[] image = rs.getBytes("avatar_image");
                    if (emoji == null && image == null) {
                        return Optional.<Avatar>empty();
                    }
                    return Optional.of(new Avatar(emoji, rs.getString("avatar_color"), image,
                            rs.getObject("avatar_updated_at", OffsetDateTime.class)));
                }, userCode).stream().findFirst();
    }

    /** 本人のアイコン（何も決めていなければ empty）。 */
    public Optional<Avatar> findById(long userId) {
        return jdbcTemplate.query("SELECT user_code FROM users WHERE id = ?",
                (rs, i) -> rs.getString("user_code"), userId)
                .stream().findFirst()
                .flatMap(code -> findByUserCode(code).orElse(Optional.empty()));
    }

    /** 絵文字のアイコンにする（写真は消す）。 */
    public void updateEmoji(long userId, String emoji, String color) {
        jdbcTemplate.update("""
                UPDATE users
                SET avatar_emoji = ?, avatar_color = ?, avatar_image = NULL, avatar_updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
                """, emoji, color, userId);
    }

    /** 写真のアイコンにする（絵文字は消す）。 */
    public void updateImage(long userId, byte[] image) {
        jdbcTemplate.update("""
                UPDATE users
                SET avatar_emoji = NULL, avatar_color = NULL, avatar_image = ?, avatar_updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
                """, image, userId);
    }

    /** 何も決めていない状態（頭文字）に戻す。 */
    public void clear(long userId) {
        jdbcTemplate.update("""
                UPDATE users
                SET avatar_emoji = NULL, avatar_color = NULL, avatar_image = NULL, avatar_updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
                """, userId);
    }
}
