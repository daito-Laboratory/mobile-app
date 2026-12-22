package com.mobileapp.backend.common;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

// 開発環境の合言葉（Basic 認証）。DB なしで動く
class DevAccessFilterTest {

    private final DevAccessFilter filter = new DevAccessFilter("team", "secret");

    @Test
    void 合言葉を設定していなければ何もしない() throws Exception {
        DevAccessFilter disabled = new DevAccessFilter("", "");
        MockFilterChain chain = new MockFilterChain();
        MockHttpServletResponse response = new MockHttpServletResponse();

        disabled.doFilter(new MockHttpServletRequest("GET", "/"), response, chain);

        assertThat(disabled.enabled()).isFalse();
        assertThat(chain.getRequest()).isNotNull();
        assertThat(response.getStatus()).isEqualTo(200);
    }

    @Test
    void 合言葉がなければ401で入力画面を出させる() throws Exception {
        MockFilterChain chain = new MockFilterChain();
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(new MockHttpServletRequest("GET", "/api/balance"), response, chain);

        assertThat(response.getStatus()).isEqualTo(401);
        assertThat(response.getHeader("WWW-Authenticate")).startsWith("Basic");
        assertThat(response.getHeader("X-Robots-Tag")).contains("noindex");
        assertThat(chain.getRequest()).isNull();
    }

    @Test
    void 合言葉が違えば401() throws Exception {
        MockFilterChain chain = new MockFilterChain();
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request("/", "team", "wrong"), response, chain);

        assertThat(response.getStatus()).isEqualTo(401);
        assertThat(chain.getRequest()).isNull();
    }

    @Test
    void 合言葉が合えば通す() throws Exception {
        MockFilterChain chain = new MockFilterChain();
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request("/pay/1", "team", "secret"), response, chain);

        assertThat(chain.getRequest()).isNotNull();
        assertThat(response.getStatus()).isEqualTo(200);
        assertThat(response.getHeader("X-Robots-Tag")).contains("noindex");
    }

    @Test
    void 起動確認のURLは合言葉なしで開ける() throws Exception {
        MockFilterChain chain = new MockFilterChain();
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(new MockHttpServletRequest("GET", "/api/health"), response, chain);

        assertThat(chain.getRequest()).isNotNull();
    }

    @Test
    void 形の壊れた認証ヘッダーは401() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/");
        request.addHeader("Authorization", "Basic これは不正な値");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, new MockFilterChain());

        assertThat(response.getStatus()).isEqualTo(401);
    }

    private static MockHttpServletRequest request(String uri, String username, String password) {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", uri);
        String token = Base64.getEncoder()
                .encodeToString((username + ":" + password).getBytes(StandardCharsets.UTF_8));
        request.addHeader("Authorization", "Basic " + token);
        return request;
    }
}
