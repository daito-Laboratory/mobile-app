package com.mobileapp.backend.user;

import jakarta.validation.constraints.NotBlank;

/** 絵文字のアイコンにする。例: {"emoji":"🐱","color":"#e60012"}（どちらも AvatarOptions の中から） */
public record UpdateAvatarRequest(
        @NotBlank(message = "絵文字を選んでください")
        String emoji,

        @NotBlank(message = "色を選んでください")
        String color) {
}
