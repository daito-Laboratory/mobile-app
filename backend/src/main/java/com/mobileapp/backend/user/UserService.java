package com.mobileapp.backend.user;

import java.util.List;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * 他の機能（送金・ホームなど）から利用者を探すためのサービス。
 *
 * UserRepository を直接使わず、ここを通す。見つからないときのエラーを1か所にまとめるためと、
 * パスワードのハッシュ（UserAccount.passwordHash）を他の機能に渡さないため（UserProfile で返す）。
 * 新規登録・ログイン・プロフィール編集は AuthService。
 */
@Service
public class UserService {

    private static final int MAX_USER_CODE_LENGTH = 30;

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    /** users.id で探す。いなければ 404。 */
    public UserProfile getUser(long id) {
        return userRepository.findById(id)
                .map(UserService::toProfile)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "ユーザーが見つかりません"));
    }

    /** 公開 ID（users.user_code）で探す。前後の空白は無視する。いなければ 404。 */
    public UserProfile getUserByCode(String userCode) {
        String code = userCode == null ? "" : userCode.strip();
        return userRepository.findByUserCode(code)
                .map(UserService::toProfile)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "ユーザーIDが見つかりません"));
    }

    /**
     * 送金・請求の相手を、ユーザーIDか電話番号で探す。電話番号の形（ハイフンや全角があってもよい）なら先に電話番号で探し、
     * いなければユーザーIDで探す。どちらもいなければ 404。返事に電話番号は含めない。
     */
    public UserProfile getUserByCodeOrPhone(String query) {
        return PhoneNumber.normalize(query)
                .flatMap(userRepository::findByPhoneNumber)
                .or(() -> userRepository.findByUserCode(query == null ? "" : query.strip()))
                .map(UserService::toProfile)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "ユーザーIDまたは電話番号が見つかりません"));
    }

    /** ユーザーIDの先頭一致候補を返す。ログイン中の本人は候補に含めない。 */
    @Transactional(readOnly = true)
    public List<UserProfile> searchByUserCodePrefix(long currentUserId, String prefix) {
        String normalizedPrefix = prefix == null ? "" : prefix.strip().toLowerCase(Locale.ROOT);
        if (normalizedPrefix.isEmpty()
                || normalizedPrefix.length() > MAX_USER_CODE_LENGTH
                || !normalizedPrefix.matches("[a-z0-9_]+")) {
            return List.of();
        }
        return userRepository.findByUserCodePrefix(normalizedPrefix, currentUserId);
    }

    private static UserProfile toProfile(UserAccount account) {
        return new UserProfile(account.id(), account.userCode(), account.displayName());
    }
}
