package com.mobileapp.backend.user;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

// DB なしで動くテスト（PasswordResetService をモックに置き換える）。どれもログインしていない状態で呼ぶ
@WebMvcTest(PasswordResetController.class)
class PasswordResetControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private PasswordResetService passwordResetService;

    @Test
    void リンクを送ってもらうと202で_アプリの入口を渡す() throws Exception {
        mockMvc.perform(post("/api/auth/password-reset/request").contentType(MediaType.APPLICATION_JSON)
                .content("{\"phoneNumber\":\"09000000001\"}"))
                .andExpect(status().isAccepted());

        verify(passwordResetService).requestReset("09000000001", "http://localhost");
    }

    @Test
    void 電話番号が空なら400() throws Exception {
        mockMvc.perform(post("/api/auth/password-reset/request").contentType(MediaType.APPLICATION_JSON)
                .content("{\"phoneNumber\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("電話番号を入力してください"));
        verifyNoInteractions(passwordResetService);
    }

    @Test
    void 合言葉と新しいパスワードで再設定すると204() throws Exception {
        mockMvc.perform(post("/api/auth/password-reset/confirm").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"tok\",\"password\":\"newpassword1\"}"))
                .andExpect(status().isNoContent());

        verify(passwordResetService).resetPassword("tok", "newpassword1");
    }

    @Test
    void 合言葉が使えなければ400とメッセージ() throws Exception {
        doThrow(new ResponseStatusException(HttpStatus.BAD_REQUEST, PasswordResetService.TOKEN_INVALID))
                .when(passwordResetService).resetPassword(anyString(), anyString());

        mockMvc.perform(post("/api/auth/password-reset/confirm").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"old\",\"password\":\"newpassword1\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(status().reason(PasswordResetService.TOKEN_INVALID)); // 実際の HTTP では JSON の message になる
    }

    @Test
    void 短いパスワードや合言葉なしは400() throws Exception {
        mockMvc.perform(post("/api/auth/password-reset/confirm").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"tok\",\"password\":\"short\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("パスワードは8文字以上64文字以内にしてください"));
        mockMvc.perform(post("/api/auth/password-reset/confirm").contentType(MediaType.APPLICATION_JSON)
                .content("{\"password\":\"newpassword1\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("リンクが正しくありません。SMS のリンクを、もう一度開いてください"));
        verifyNoInteractions(passwordResetService);
    }
}
