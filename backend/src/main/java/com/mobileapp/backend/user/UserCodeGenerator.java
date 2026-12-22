package com.mobileapp.backend.user;

import java.security.SecureRandom;

import org.springframework.stereotype.Component;

/**
 * 新規登録のときに自動で発行するユーザーID（users.user_code）を作る。
 * 英小文字と数字の8文字。読み間違えやすい i / l / o / 0 / 1 は使わない（送金相手にIDを伝えるときのため）。
 * DB の形式チェック（英小文字・数字・_ で3〜30文字）に収まる。重複したら呼び出し側が作り直す。
 */
@Component
public class UserCodeGenerator {

    static final String ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
    static final int LENGTH = 8;

    private final SecureRandom random = new SecureRandom();

    public String next() {
        StringBuilder code = new StringBuilder(LENGTH);
        for (int i = 0; i < LENGTH; i++) {
            code.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        }
        return code.toString();
    }
}
