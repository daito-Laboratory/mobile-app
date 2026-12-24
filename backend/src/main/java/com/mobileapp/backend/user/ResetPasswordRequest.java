package com.mobileapp.backend.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** リンクの合言葉（token）と、新しいパスワード。 */
public record ResetPasswordRequest(
        @NotBlank(message = "リンクが正しくありません。SMS のリンクを、もう一度開いてください")
        String token,

        @NotBlank(message = "パスワードを入力してください")
        @Size(min = AuthService.PASSWORD_MIN, max = AuthService.PASSWORD_MAX,
                message = "パスワードは8文字以上64文字以内にしてください")
        String password) {
}
