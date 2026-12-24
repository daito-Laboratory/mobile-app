package com.mobileapp.backend.user;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Optional;

import org.springframework.dao.DuplicateKeyException;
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

    static final String LOGIN_FAILED = "ユーザーID（電話番号）またはパスワードが違います";
    static final String PHONE_INVALID = "電話番号は0から始まる10桁か11桁で入力してください";
    static final String PHONE_TAKEN = "この電話番号はすでに登録されています";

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

    /** 新規登録。ユーザーIDを自動で発行し、残高0円の口座も作る。電話番号は必須で、ほかの人と同じ番号は使えない。 */
    @Transactional
    public UserProfile signup(String displayName, String phoneNumber, String password) {
        String name = validDisplayName(displayName);
        String phone = validPhoneNumber(phoneNumber);
        validatePassword(password);
        if (userRepository.findByPhoneNumber(phone).isPresent()) {
            throw phoneTaken();
        }
        String hash = passwordEncoder.encode(password);

        for (int attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
            String userCode = codeGenerator.next();
            Optional<Long> id;
            try {
                id = userRepository.insertIfAbsent(userCode, name, hash, phone);
            } catch (DuplicateKeyException e) {
                // 確かめたあとに、同じ番号の登録が同時に届いた場合
                throw phoneTaken();
            }
            if (id.isPresent()) {
                userRepository.insertAccount(id.get());
                return new UserProfile(id.get(), userCode, name);
            }
        }
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "ユーザーIDを発行できませんでした。もう一度お試しください");
    }

    /**
     * ログインの照合。loginId はユーザーIDか電話番号。電話番号の形なら先に電話番号で探し、いなければユーザーIDで探す。
     * IDが無い場合もパスワードが違う場合も、同じメッセージの 401 にする。
     */
    public UserProfile login(String loginId, String password) {
        Optional<UserAccount> user = PhoneNumber.normalize(loginId)
                .flatMap(userRepository::findByPhoneNumber)
                .or(() -> userRepository.findByUserCode(normalize(loginId)));
        String hash = user.map(UserAccount::passwordHash).orElse(dummyHash);
        boolean matches = !tooLongForBcrypt(password) && passwordEncoder.matches(password, hash);
        if (user.isEmpty() || !matches) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, LOGIN_FAILED);
        }
        return new UserProfile(user.get().id(), user.get().userCode(), user.get().displayName());
    }

    /** 本人の情報（電話番号を含む）。 */
    public MyProfile me(long userId) {
        return userRepository.findById(userId)
                .map(u -> new MyProfile(u.id(), u.userCode(), u.displayName(), u.phoneNumber()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "ログインしてください"));
    }

    /** 電話番号の登録・変更（電話番号ができる前に登録した人も、ここで登録する）。 */
    @Transactional
    public MyProfile updatePhoneNumber(long userId, String phoneNumber) {
        String phone = validPhoneNumber(phoneNumber);
        if (userRepository.phoneNumberUsedByOthers(phone, userId)) {
            throw phoneTaken();
        }
        boolean updated;
        try {
            updated = userRepository.updatePhoneNumber(userId, phone);
        } catch (DuplicateKeyException e) {
            throw phoneTaken();
        }
        if (!updated) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "ログインしてください");
        }
        return me(userId);
    }

    public MyProfile updateDisplayName(long userId, String displayName) {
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

    /** パスワードの決まり（新規登録と再設定で同じ）。合わなければ 400。 */
    static void validatePassword(String password) {
        if (password == null || password.length() < PASSWORD_MIN || password.length() > PASSWORD_MAX) {
            throw badRequest("パスワードは8文字以上64文字以内にしてください");
        }
        if (tooLongForBcrypt(password)) {
            throw badRequest("パスワードが長すぎます（全角文字が多いときは短くしてください）");
        }
    }

    private static String validPhoneNumber(String phoneNumber) {
        return PhoneNumber.normalize(phoneNumber).orElseThrow(() -> badRequest(PHONE_INVALID));
    }

    private static ResponseStatusException phoneTaken() {
        return new ResponseStatusException(HttpStatus.CONFLICT, PHONE_TAKEN);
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
