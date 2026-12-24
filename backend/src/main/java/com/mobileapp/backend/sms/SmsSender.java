package com.mobileapp.backend.sms;

/**
 * 電話番号に SMS を送る。仕様は docs/user-settings.md の「パスワードの再設定」。
 * 今は本物の SMS を送らず、お試し SMS（DemoSmsSender）に入れる。
 * 本物を送るときは、SMS サービスを使う実装を作ってこれと差し替える（呼ぶ側は変えなくてよい）。
 */
public interface SmsSender {

    /** phoneNumber（数字だけ）に text を送る。 */
    void send(String phoneNumber, String text);
}
