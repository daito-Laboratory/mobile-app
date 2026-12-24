package com.mobileapp.backend.balance;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.OffsetDateTime;
import java.util.List;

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
    void 自分のチャージ履歴を返す() throws Exception {
        when(balanceService.getCharges(1L)).thenReturn(List.of(
                new ChargeHistoryItem(2, 3_000, 13_000, OffsetDateTime.parse("2026-12-24T12:00:00+09:00"))));

        mockMvc.perform(get("/api/balance/charges")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/balance/charges").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].amount").value(3_000))
                .andExpect(jsonPath("$[0].balanceAfter").value(13_000))
                .andExpect(jsonPath("$[0].createdAt").exists());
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
