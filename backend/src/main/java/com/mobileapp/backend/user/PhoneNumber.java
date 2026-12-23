package com.mobileapp.backend.user;

import java.text.Normalizer;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * 電話番号の書き方をそろえる。DB には数字だけ（ハイフンなし、0から始まる10〜11桁）で保存する。
 * 「090-1234-5678」「０９０ １２３４ ５６７８」のような入力も、同じ「09012345678」として扱う。
 */
public final class PhoneNumber {

    /** users.phone_number の CHECK と同じ形 */
    private static final Pattern VALID = Pattern.compile("0[0-9]{9,10}");
    /** 入力に混ざってよい区切り（ハイフン・空白・かっこ） */
    private static final Pattern SEPARATORS = Pattern.compile("[\\s()\\-‐‑–—−ー]");

    private PhoneNumber() {
    }

    /** 区切りを除いて全角数字を半角にする。電話番号の形でなければ empty。 */
    public static Optional<String> normalize(String input) {
        if (input == null) {
            return Optional.empty();
        }
        String digits = SEPARATORS.matcher(Normalizer.normalize(input, Normalizer.Form.NFKC)).replaceAll("");
        return VALID.matcher(digits).matches() ? Optional.of(digits) : Optional.empty();
    }
}
