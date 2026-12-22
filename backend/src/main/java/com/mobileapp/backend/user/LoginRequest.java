package com.mobileapp.backend.user;

import jakarta.validation.constraints.NotBlank;

/** ログイン。 */
public record LoginRequest(
        @NotBlank(message = "ユーザーIDを入力してください")
        String userCode,

        @NotBlank(message = "パスワードを入力してください")
        String password) {
}
