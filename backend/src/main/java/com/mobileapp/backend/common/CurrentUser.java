package com.mobileapp.backend.common;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.server.ResponseStatusException;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

/**
 * ログイン中のユーザーID（users.id）を返す。
 *
 * ログイン状態は HTTP セッション（Cookie）に持つ。ログイン・新規登録のときに signIn で
 * セッションにユーザーIDを入れ、ログアウトのときに signOut で消す（user/AuthController）。
 * 各機能は currentUser.id() を呼ぶだけでよい。ログインしていなければ 401 になる。
 */
@Component
public class CurrentUser {

    /** セッションにユーザーID（Long）を入れるときのキー。テストでは sessionAttr(SESSION_KEY, 1L) で「ログイン済み」にできる。 */
    public static final String SESSION_KEY = "userId";

    public long id() {
        if (!(RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs)) {
            throw unauthorized();
        }
        HttpSession session = attrs.getRequest().getSession(false);
        if (session != null && session.getAttribute(SESSION_KEY) instanceof Long userId) {
            return userId;
        }
        throw unauthorized();
    }

    /**
     * ログイン済みにする。古いセッションは捨てて新しく作る
     * （ログイン前のセッションIDを使い回されて乗っ取られるのを防ぐため）。
     */
    public static void signIn(HttpServletRequest request, long userId) {
        HttpSession old = request.getSession(false);
        if (old != null) {
            old.invalidate();
        }
        request.getSession(true).setAttribute(SESSION_KEY, userId);
    }

    /** ログアウトする。ログインしていなくても何も起きない。 */
    public static void signOut(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
    }

    private static ResponseStatusException unauthorized() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "ログインしてください");
    }
}
