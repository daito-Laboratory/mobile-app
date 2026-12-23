package com.mobileapp.backend.user;

import jakarta.validation.constraints.NotBlank;

/** 電話番号の登録・変更（形のチェックは AuthService で行う）。 */
public record UpdatePhoneRequest(
        @NotBlank(message = "電話番号を入力してください")
        String phoneNumber) {
}
