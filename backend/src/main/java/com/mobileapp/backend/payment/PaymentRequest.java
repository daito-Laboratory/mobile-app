package com.mobileapp.backend.payment;

import java.math.BigDecimal;
import java.util.UUID;
import jakarta.validation.constraints.*;
import com.mobileapp.backend.transfer.TransferService;

public record PaymentRequest(
        @NotBlank(message = "相手のユーザーIDを入力してください") String payerUserCode,
        @NotNull(message = "金額を入力してください")
        @Min(value = 1, message = "1円以上で入力してください")
        @Digits(integer = 6, fraction = 0, message = "金額は100,000円以下の整数で入力してください")
        @Max(value = TransferService.MAX_TRANSFER_AMOUNT, message = "請求は100,000円までです") BigDecimal amount,
        @NotNull(message = "請求の識別子が必要です") UUID requestId,
        String memo) {
}
