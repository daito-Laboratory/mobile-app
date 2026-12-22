package com.mobileapp.backend.common;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * 開発環境（Render）を、合言葉を知っている開発者だけが開けるようにする（Basic 認証）。
 *
 * 環境変数 DEV_ACCESS_USER・DEV_ACCESS_PASSWORD の両方を設定したときだけ有効になる。
 * 設定していなければ何もしない（各自の PC・CI・E2E テストは今までどおり）。
 * 合言葉を通ったあとは、今までどおりアプリのログイン（alice など）がある。
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class DevAccessFilter extends OncePerRequestFilter {

    /** Render が「起動できたか」を確かめるのに使うので、合言葉なしで開ける（DB につながっているかしか返さない） */
    private static final String HEALTH_PATH = "/api/health";

    private final byte[] expected;

    public DevAccessFilter(@Value("${app.dev-access.username:}") String username,
            @Value("${app.dev-access.password:}") String password) {
        this.expected = username.isBlank() || password.isBlank()
                ? null
                : (username + ":" + password).getBytes(StandardCharsets.UTF_8);
    }

    /** 合言葉のチェックが有効か。 */
    boolean enabled() {
        return expected != null;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !enabled() || HEALTH_PATH.equals(request.getRequestURI());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        // 検索エンジンに載せない
        response.setHeader("X-Robots-Tag", "noindex, nofollow");
        if (matches(request.getHeader(HttpHeaders.AUTHORIZATION))) {
            chain.doFilter(request, response);
            return;
        }
        // ブラウザに ID・パスワードの入力画面を出させる
        response.setHeader(HttpHeaders.WWW_AUTHENTICATE, "Basic realm=\"dev\", charset=\"UTF-8\"");
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType("text/plain;charset=UTF-8");
        response.getWriter().write("開発環境です。チームの合言葉を入力してください");
    }

    private boolean matches(String authorization) {
        if (authorization == null || !authorization.startsWith("Basic ")) {
            return false;
        }
        byte[] given;
        try {
            given = Base64.getDecoder().decode(authorization.substring("Basic ".length()).trim());
        } catch (IllegalArgumentException e) {
            return false;
        }
        // かかった時間から合言葉を推測されないよう、どこで違っても同じ時間で比べる
        return MessageDigest.isEqual(given, expected);
    }
}
