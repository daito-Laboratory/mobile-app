package com.mobileapp.backend.user;

import java.time.OffsetDateTime;
import java.util.Optional;

/**
 * 本人のアイコンの設定（設定画面で、今の選び方を出すため）。
 * type は INITIAL（何も決めていない。頭文字）・EMOJI・IMAGE のどれか。写真そのものは GET /api/users/{userCode}/avatar で取る。
 * 例: {"type":"EMOJI","emoji":"🐱","color":"#e60012","updatedAt":"2026-12-23T15:00:00+09:00"}
 */
public record AvatarSettingsResponse(String type, String emoji, String color, OffsetDateTime updatedAt) {

    static AvatarSettingsResponse from(Optional<Avatar> avatar) {
        if (avatar.isEmpty()) {
            return new AvatarSettingsResponse("INITIAL", null, null, null);
        }
        Avatar a = avatar.get();
        return a.isImage()
                ? new AvatarSettingsResponse("IMAGE", null, null, a.updatedAt())
                : new AvatarSettingsResponse("EMOJI", a.emoji(), a.color(), a.updatedAt());
    }
}
