package com.mobileapp.backend.user;

import java.time.OffsetDateTime;

/**
 * 利用者が決めたアイコン。絵文字（emoji と color）か写真（image、JPEG）のどちらか一方。
 * 何も決めていない人は、この record を作らない（Optional.empty()）。
 */
public record Avatar(String emoji, String color, byte[] image, OffsetDateTime updatedAt) {

    public boolean isImage() {
        return image != null;
    }
}
