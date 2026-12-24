package com.mobileapp.backend.transfer;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** 請求への支払いで送る任意のメモ。請求と送金で入力規則を共通にする。 */
public record MemoRequest(String memo) {
    public static String normalize(String memo) {
        if (memo == null || memo.isBlank()) return null;
        String text = memo.strip();
        if (text.length() > 100 || text.chars().anyMatch(Character::isISOControl)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "メモは100文字以内の1行で入力してください");
        }
        return text;
    }
}
