package com.mobileapp.backend.sms;

import java.time.OffsetDateTime;

/**
 * お試し SMS の1通。API の返事にもそのまま使う。
 * to：送り先の電話番号（下4桁だけ見せる）。link：本文の中のリンクの、アプリの中の行き先（画面で押せるようにする）。
 * 例: {"to":"*******0001","text":"【送金アプリ】…","link":"/password/reset?token=…","sentAt":"2026-12-24T10:00:00+09:00"}
 */
public record DemoSms(String to, String text, String link, OffsetDateTime sentAt) {
}
