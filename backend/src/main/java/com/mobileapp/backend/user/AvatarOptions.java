package com.mobileapp.backend.user;

import java.util.List;

/**
 * アイコンに選べる絵文字と背景の色。画面（frontend/src/features/avatar/avatarOptions.js）と同じものにそろえる。
 * 用意した中からだけ選べるようにして、アイコンの画像（SVG）に好きな文字を入れられないようにする。
 */
public final class AvatarOptions {

    public static final List<String> EMOJIS = List.of(
            "😀", "😎", "🥳", "🤗", "🐱", "🐶", "🐻", "🐼",
            "🐰", "🦊", "🐸", "🐧", "🌸", "🌻", "🍀", "⭐",
            "🍙", "🍓", "⚽", "🎮");

    public static final List<String> COLORS = List.of(
            "#e60012", "#f97316", "#eab308", "#22c55e",
            "#0ea5e9", "#6366f1", "#ec4899", "#64748b");

    private AvatarOptions() {
    }
}
