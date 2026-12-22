package com.mobileapp.backend.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** プロフィールの編集。変えられるのは表示名だけ（ユーザーIDはあとから変更できない）。 */
public record UpdateProfileRequest(
        @NotBlank(message = "表示名を入力してください")
        @Size(max = AuthService.DISPLAY_NAME_MAX, message = "表示名は50文字以内にしてください")
        String displayName) {
}
