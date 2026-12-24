package com.mobileapp.backend.sms;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** お試し SMS の受信箱。ログインしていなくても見られる（パスワードを忘れた人が使うため）。このブラウザに届いた分だけを返す。 */
@RestController
public class DemoSmsController {

    private final DemoSmsSender demoSmsSender;

    public DemoSmsController(DemoSmsSender demoSmsSender) {
        this.demoSmsSender = demoSmsSender;
    }

    @GetMapping("/api/demo-sms")
    public List<DemoSms> inbox() {
        return demoSmsSender.inbox();
    }
}
