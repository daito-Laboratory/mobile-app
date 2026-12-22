package com.mobileapp.backend.user;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** 新規登録・ログインの照合・プロフィール編集。 */
@Service
public class AuthService {

    public static final int DISPLAY_NAME_MAX = 50; // users.display_name VARCHAR(50)
    public static final int PASSWORD_MIN = 8;
    public static final int PASSWORD_MAX = 64;
    /** BCrypt が扱えるのは先頭 72 バイトまで。それを超える長さは受け付けない。 */
    static final int BCRYPT_MAX_BYTES = 72;
    /** 自動発行したユーザーIDが重複したときに作り直す回数の上限。 */
    static final int MAX_CODE_ATTEMPTS = 10;

    static final String LOGIN_FAILED = "ユーザーIDまたはパスワードが違います";

    private final UserRepository userRepository;
    private final UserCodeGenerator codeGenerator;
    private final PasswordEncoder passwordEncoder;
    /** 存在しないユーザーIDでも BCrypt の照合を1回行い、応答時間の差から「そのIDがあるか」を推測されないようにする。 */
    private final String dummyHash;

    public AuthService(UserRepository userRepository, UserCodeGenerator codeGenerator,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.codeGenerator = codeGenerator;
        this.passwordEncoder = passwordEncoder;
        this.dummyHash = passwordEncoder.encode("dummy-password-for-timing");
    }

    /** 新規登録。ユーザーIDを自動で発行し、残高0円の口座も作る。 */
    @Transactional
    public UserProfile signup(String displayName, String password) {
        String name = validDisplayName(displayName);
        if (password == null || password.length() < PASSWORD_MIN || password.length() > PASSWORD_MAX) {
            throw badRequest("パスワードは8文字以上64文字以内にしてください");
        }
        if (tooLongForBcrypt(password)) {
            throw badRequest("パスワードが長すぎます（全角文字が多いときは短くしてください）");
        }
        String hash = passwordEncoder.encode(password);

        for (int attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
            String userCode = codeGenerator.next();
            Optional<Long> id = userRepository.insertIfAbsent(userCode, name, hash);
            if (id.isPresent()) {
                userRepository.insertAccount(id.get());
                return new UserProfile(id.get(), userCode, name);
            }
        }
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "ユーザーIDを発行できませんでした。もう一度お試しください");
    }

    /** ログインの照合。IDが無い場合もパスワードが違う場合も、同じメッセージの 401 にする。 */
    public UserProfile login(String userCode, String password) {
        Optional<UserAccount> user = userRepository.findByUserCode(normalize(userCode));
        String hash = user.map(UserAccount::passwordHash).orElse(dummyHash);
        boolean matches = !tooLongForBcrypt(password) && passwordEncoder.matches(password, hash);
        if (user.isEmpty() || !matches) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, LOGIN_FAILED);
        }
        return new UserProfile(user.get().id(), user.get().userCode(), user.get().displayName());
    }

    public UserProfile me(long userId) {
        return userRepository.findById(userId)
                .map(u -> new UserProfile(u.id(), u.userCode(), u.displayName()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "ログインしてください"));
    }

    public UserProfile updateDisplayName(long userId, String displayName) {
        String name = validDisplayName(displayName);
        if (!userRepository.updateDisplayName(userId, name)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "ログインしてください");
        }
        return me(userId);
    }

    private static String validDisplayName(String displayName) {
        String name = displayName == null ? "" : displayName.strip();
        if (name.isEmpty()) {
            throw badRequest("表示名を入力してください");
        }
        if (name.length() > DISPLAY_NAME_MAX) {
            throw badRequest("表示名は50文字以内にしてください");
        }
        return name;
    }

    /** ユーザーIDは英小文字で保存しているので、前後の空白と大文字小文字の違いは無視する。 */
    private static String normalize(String userCode) {
        return userCode == null ? "" : userCode.strip().toLowerCase(Locale.ROOT);
    }

    private static boolean tooLongForBcrypt(String password) {
        return password == null || password.getBytes(StandardCharsets.UTF_8).length > BCRYPT_MAX_BYTES;
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
