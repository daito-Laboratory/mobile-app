package com.mobileapp.backend.user;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.mobileapp.backend.sms.SmsSender;

/**
 * パスワードの再設定。仕様は docs/user-settings.md の「パスワードの再設定」。
 * 1. 電話番号を受け取り、登録されていれば、再設定のリンクを SMS で送る（登録されていなくても返事は同じ）
 * 2. リンクの合言葉と新しいパスワードを受け取り、パスワードを変える（合言葉は30分で切れて、1回しか使えない）
 */
@Service
public class PasswordResetService {

    /** リンクが使える時間（分） */
    static final int TOKEN_MINUTES = 30;
    /** 同じ人に続けて送れる間隔（秒） */
    static final int RESEND_INTERVAL_SECONDS = 60;
    static final String TOKEN_INVALID = "このリンクは使えません。期限が切れたか、すでに使われています。もう一度やり直してください";

    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final PasswordResetRepository resetRepository;
    private final PasswordEncoder passwordEncoder;
    private final SmsSender smsSender;

    public PasswordResetService(UserRepository userRepository, PasswordResetRepository resetRepository,
            PasswordEncoder passwordEncoder, SmsSender smsSender) {
        this.userRepository = userRepository;
        this.resetRepository = resetRepository;
        this.passwordEncoder = passwordEncoder;
        this.smsSender = smsSender;
    }

    /**
     * 再設定のリンクを SMS で送る。appUrl はアプリの入口（例：https://example.com）。
     * 電話番号の形が違えば 400。登録されていない番号や、1分以内に送ったばかりのときは、何もしないで終わる
     * （返事を変えると、その番号が登録されているかを知られてしまうため）。
     */
    @Transactional
    public void requestReset(String phoneNumber, String appUrl) {
        String phone = PhoneNumber.normalize(phoneNumber)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, AuthService.PHONE_INVALID));
        Optional<UserAccount> user = userRepository.findByPhoneNumber(phone);
        if (user.isEmpty() || resetRepository.createdWithin(user.get().id(), RESEND_INTERVAL_SECONDS)) {
            return;
        }
        long userId = user.get().id();
        String token = newToken();
        resetRepository.revokeAll(userId); // 前に送ったリンクは使えなくする
        resetRepository.insert(userId, hash(token), TOKEN_MINUTES);
        smsSender.send(phone, "【送金アプリ】パスワードの再設定は、" + TOKEN_MINUTES + "分以内に次のリンクから行ってください。"
                + "心当たりがなければ、このメッセージは無視してください。\n"
                + appUrl + "/password/reset?token=" + token);
    }

    /** 新しいパスワードにする。合言葉が使えなければ 400。使えたら、その人のほかのリンクも使えなくする。 */
    @Transactional
    public void resetPassword(String token, String newPassword) {
        AuthService.validatePassword(newPassword); // 合言葉を使う前に確かめる（パスワードの間違いでリンクを無駄にしない）
        long userId = resetRepository.consume(hash(token == null ? "" : token.strip()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, TOKEN_INVALID));
        userRepository.updatePasswordHash(userId, passwordEncoder.encode(newPassword));
        resetRepository.revokeAll(userId);
    }

    /** 推測できない合言葉（32バイトの乱数を、URL に入れられる文字にしたもの） */
    static String newToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    /** DB には合言葉そのものではなく SHA-256 を保存する（DB を見られても、リンクを作れないように） */
    static String hash(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
