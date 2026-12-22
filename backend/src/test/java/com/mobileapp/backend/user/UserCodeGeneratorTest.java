package com.mobileapp.backend.user;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashSet;
import java.util.Set;

import org.junit.jupiter.api.Test;

class UserCodeGeneratorTest {

    private final UserCodeGenerator generator = new UserCodeGenerator();

    @Test
    void 英小文字と数字の8文字で_読み間違えやすい文字は使わない() {
        for (int i = 0; i < 1000; i++) {
            assertThat(generator.next()).matches("[abcdefghjkmnpqrstuvwxyz23456789]{8}");
        }
    }

    @Test
    void DBの形式チェックに収まる() {
        // db/init/01_schema.sql: CHECK (user_code ~ '^[a-z0-9_]{3,30}$')
        for (int i = 0; i < 1000; i++) {
            assertThat(generator.next()).matches("^[a-z0-9_]{3,30}$");
        }
    }

    @Test
    void 毎回違うIDになる() {
        Set<String> codes = new HashSet<>();
        for (int i = 0; i < 1000; i++) {
            codes.add(generator.next());
        }
        assertThat(codes).hasSize(1000);
    }
}
