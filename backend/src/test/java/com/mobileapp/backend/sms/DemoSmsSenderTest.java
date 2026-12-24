package com.mobileapp.backend.sms;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

// お試し SMS：送るように頼んだブラウザ（セッション）にだけ届く
class DemoSmsSenderTest {

    private final DemoSmsSender sender = new DemoSmsSender();
    private MockHttpServletRequest request;

    @BeforeEach
    void setUp() {
        request = new MockHttpServletRequest();
        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(request));
    }

    @AfterEach
    void tearDown() {
        RequestContextHolder.resetRequestAttributes();
    }

    @Test
    void 送ると_そのセッションの受信箱に新しい順で入り_リンクの行き先と下4桁の番号が付く() {
        sender.send("09000000001", "1通目 http://localhost:5173/password/reset?token=aaa");
        sender.send("09000000001", "2通目\nhttps://example.com/password/reset?token=bbb");

        assertThat(sender.inbox()).hasSize(2);
        DemoSms latest = sender.inbox().getFirst();
        assertThat(latest.text()).startsWith("2通目");
        assertThat(latest.link()).isEqualTo("/password/reset?token=bbb");
        assertThat(latest.to()).isEqualTo("*******0001");
    }

    @Test
    void ほかのセッションには届かない() {
        sender.send("09000000001", "http://localhost/password/reset?token=aaa");

        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(new MockHttpServletRequest()));
        assertThat(sender.inbox()).isEmpty();
    }

    @Test
    void ためておくのは20通まで() {
        for (int i = 0; i < DemoSmsSender.MAX_MESSAGES + 5; i++) {
            sender.send("09000000001", "通知" + i);
        }
        assertThat(sender.inbox()).hasSize(DemoSmsSender.MAX_MESSAGES);
        assertThat(sender.inbox().getFirst().text()).isEqualTo("通知24");
    }
}
