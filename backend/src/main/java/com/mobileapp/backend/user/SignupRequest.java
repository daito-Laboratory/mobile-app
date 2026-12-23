package com.mobileapp.backend.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** 新規登録。ユーザーID（user_code）は入力させず、サーバーが自動で発行する。 */
public record SignupRequest(
        @NotBlank(message = "表示名を入力してください")
        @Size(max = AuthService.DISPLAY_NAME_MAX, message = "表示名は50文字以内にしてください")
        String displayName,

        @NotBlank(message = "電話番号を入力してください")
        String phoneNumber,

        @NotBlank(message = "パスワードを入力してください")
        @Size(min = AuthService.PASSWORD_MIN, max = AuthService.PASSWORD_MAX,
                message = "パスワードは8文字以上64文字以内にしてください")
        String password) {
}
