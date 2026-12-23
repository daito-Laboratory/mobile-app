package com.mobileapp.backend.user;

import jakarta.validation.constraints.NotBlank;

/** ログイン。userCode には、ユーザーIDか電話番号のどちらかを入れる（名前は前からの互換のため userCode のまま）。 */
public record LoginRequest(
        @NotBlank(message = "ユーザーIDか電話番号を入力してください")
        String userCode,

        @NotBlank(message = "パスワードを入力してください")
        String password) {
}
