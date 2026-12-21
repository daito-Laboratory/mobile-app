package com.mobileapp.backend.balance;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.mobileapp.backend.common.CurrentUser;

// DB なしで動くテスト（BalanceService をモックに置き換える）
@WebMvcTest(BalanceController.class)
@Import(CurrentUser.class)
class BalanceControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private BalanceService balanceService;

    @Test
    void 残高を返す() throws Exception {
        when(balanceService.getAccount(1L)).thenReturn(new Account(1L, 10_000));

        mockMvc.perform(get("/api/balance").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.balance").value(10_000))
                .andExpect(jsonPath("$.updatedAt").exists());
    }

    @Test
    void ユーザーIDがなければ401() throws Exception {
        mockMvc.perform(get("/api/balance"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void チャージ後の残高を返す() throws Exception {
        when(balanceService.charge(1L, 1_000L)).thenReturn(new Account(1L, 11_000));

        mockMvc.perform(post("/api/balance/charge").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"amount\":1000}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.balance").value(11_000));
    }

    @Test
    void 金額が範囲外なら400とメッセージを返す() throws Exception {
        mockMvc.perform(post("/api/balance/charge").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"amount\":100001}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("1回のチャージは100,000円までです"));

        mockMvc.perform(post("/api/balance/charge").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("金額を入力してください"));

        verifyNoInteractions(balanceService);
    }
}
