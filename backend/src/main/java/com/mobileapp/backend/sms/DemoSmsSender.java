package com.mobileapp.backend.sms;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import jakarta.servlet.http.HttpSession;

/**
 * お試し SMS。本物の SMS は送らず、送るように頼んだブラウザのセッションに入れておく
 * （そのブラウザを「SMS を受け取るスマホ」に見立てる）。中身は GET /api/demo-sms で見る。
 * 頼んだ人が中身を見られるので、本物のサービスでは使えない（docs/user-settings.md の「パスワードの再設定」）。
 */
@Component
public class DemoSmsSender implements SmsSender {

    static final String SESSION_KEY = "demoSms";
    /** 1つのセッションにためておく数の上限（古いものから消す） */
    static final int MAX_MESSAGES = 20;
    private static final ZoneId ZONE = ZoneId.of("Asia/Tokyo");
    /** 本文の中のリンク（https://…/password/reset?token=…）から、アプリの中の行き先を取り出す */
    private static final Pattern LINK = Pattern.compile("https?://[^/\\s]+(/\\S*)");

    @Override
    public void send(String phoneNumber, String text) {
        HttpSession session = currentSession();
        if (session == null) {
            return; // リクエストの外から呼ばれたとき（届け先がない）
        }
        Matcher m = LINK.matcher(text);
        String link = m.find() ? m.group(1) : null;
        synchronized (session) {
            List<DemoSms> inbox = new ArrayList<>(messages(session));
            inbox.addFirst(new DemoSms(mask(phoneNumber), text, link, OffsetDateTime.now(ZONE)));
            while (inbox.size() > MAX_MESSAGES) {
                inbox.removeLast();
            }
            session.setAttribute(SESSION_KEY, List.copyOf(inbox));
        }
    }

    /** このブラウザに届いたお試し SMS（新しい順）。 */
    public List<DemoSms> inbox() {
        HttpSession session = currentSession(false);
        return session == null ? List.of() : messages(session);
    }

    @SuppressWarnings("unchecked")
    private static List<DemoSms> messages(HttpSession session) {
        return session.getAttribute(SESSION_KEY) instanceof List<?> list ? (List<DemoSms>) list : List.of();
    }

    private static HttpSession currentSession() {
        return currentSession(true);
    }

    private static HttpSession currentSession(boolean create) {
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs) {
            return attrs.getRequest().getSession(create);
        }
        return null;
    }

    /** 電話番号は下4桁だけ見せる */
    static String mask(String phoneNumber) {
        int keep = Math.min(4, phoneNumber.length());
        return "*".repeat(phoneNumber.length() - keep) + phoneNumber.substring(phoneNumber.length() - keep);
    }
}
