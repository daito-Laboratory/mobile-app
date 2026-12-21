package com.mobileapp.backend.common;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.server.ResponseStatusException;

/**
 * ログイン中のユーザーID（users.id）を返す。
 *
 * 【仮実装】ログイン機能ができるまでは、リクエストヘッダー X-User-Id の値を使う
 * （フロントの api/client.js が自動で付ける）。
 * ログイン機能ができたら、このクラスの中身だけをセッション等から取る形に差し替える。
 * 各機能は currentUser.id() を呼ぶだけにしておけば、差し替えの影響を受けない。
 */
@Component
public class CurrentUser {

    public static final String HEADER = "X-User-Id";

    public long id() {
        if (!(RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs)) {
            throw unauthorized();
        }
        String value = attrs.getRequest().getHeader(HEADER);
        try {
            return Long.parseLong(value.trim());
        } catch (NullPointerException | NumberFormatException e) {
            throw unauthorized();
        }
    }

    private static ResponseStatusException unauthorized() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "ログインしてください");
    }
}
