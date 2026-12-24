package com.mobileapp.backend.user;

import jakarta.validation.constraints.NotBlank;

/** パスワードの再設定のリンクを送ってもらう。 */
public record PasswordResetRequest(
        @NotBlank(message = "電話番号を入力してください")
        String phoneNumber) {
}
