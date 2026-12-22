package com.mobileapp.backend.user;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * ユーザーの業務ロジック。
 *
 * 他の機能から利用者を探すときもこのクラスを使う（UserRepository を直接使わない）。
 * 見つからないときのエラーを1か所にまとめるため。
 */
@Service
public class UserService {

    /** 表示名の最大文字数（users.display_name VARCHAR(50)） */
    public static final int DISPLAY_NAME_MAX = 50;

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    /** users.id で探す。いなければ 404。 */
    @Transactional(readOnly = true)
    public User getUser(long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "ユーザーが見つかりません"));
    }

    /** 公開 ID（users.user_code）で探す。前後の空白は無視する。いなければ 404。 */
    @Transactional(readOnly = true)
    public User getUserByCode(String userCode) {
        String code = userCode == null ? "" : userCode.trim();
        return userRepository.findByUserCode(code)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "ユーザーIDが見つかりません"));
    }

    /** 表示名を変える。前後の空白は取り除く。変更後のユーザーを返す。 */
    @Transactional
    public User changeDisplayName(long id, String displayName) {
        String name = displayName == null ? "" : displayName.trim();
        if (name.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "表示名を入力してください");
        }
        if (name.length() > DISPLAY_NAME_MAX) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "表示名は50文字以内にしてください");
        }
        User user = getUser(id);
        user.changeDisplayName(name);
        return user;
    }
}
