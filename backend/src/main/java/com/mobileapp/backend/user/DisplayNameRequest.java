package com.mobileapp.backend.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** 表示名の変更 API のリクエスト。例: {"displayName":"アリス"} */
public record DisplayNameRequest(
        @NotBlank(message = "表示名を入力してください")
        @Size(max = UserService.DISPLAY_NAME_MAX, message = "表示名は50文字以内にしてください")
        String displayName) {
}
