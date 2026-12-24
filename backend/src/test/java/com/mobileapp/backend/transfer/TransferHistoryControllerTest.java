package com.mobileapp.backend.transfer;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.OffsetDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.mobileapp.backend.common.CurrentUser;

// DB なしで動くテスト（TransferHistoryService をモックに置き換える）
@WebMvcTest(TransferHistoryController.class)
@Import(CurrentUser.class)
class TransferHistoryControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private TransferHistoryService transferHistoryService;

    @Test
    void ログイン中ユーザーの送受信の履歴を返す() throws Exception {
        when(transferHistoryService.getHistory(1L)).thenReturn(List.of(
                new TransferHistoryItem("TRANSFER", 1, "SENT", "Bob", "bob", 1200,
                        OffsetDateTime.parse("2026-12-20T12:00:00Z"), "PAID", "京都旅行"),
                new TransferHistoryItem("TRANSFER", 2, "RECEIVED", "Carol", "carol", 500,
                        OffsetDateTime.parse("2026-12-19T12:00:00Z"), null, null)));

        mockMvc.perform(get("/api/transfers").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].direction").value("SENT"))
                .andExpect(jsonPath("$[0].partnerName").value("Bob"))
                .andExpect(jsonPath("$[0].partnerUserCode").value("bob"))
                .andExpect(jsonPath("$[0].amount").value(1200))
                .andExpect(jsonPath("$[0].requestStatus").value("PAID"))
                .andExpect(jsonPath("$[0].eventName").value("京都旅行"))
                .andExpect(jsonPath("$[1].requestStatus").isEmpty())
                .andExpect(jsonPath("$[1].eventName").isEmpty())
                .andExpect(jsonPath("$[1].direction").value("RECEIVED"))
                .andExpect(jsonPath("$[1].partnerName").value("Carol"));
    }

    @Test
    void 取引したことがある相手を返す() throws Exception {
        when(transferHistoryService.getPartners(1L)).thenReturn(List.of(
                new RecipientResponse("bob", "Bob"), new RecipientResponse("carol", "Carol")));

        mockMvc.perform(get("/api/transfers/partners").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].userCode").value("bob"))
                .andExpect(jsonPath("$[0].displayName").value("Bob"))
                .andExpect(jsonPath("$[0].phoneNumber").doesNotExist())
                .andExpect(jsonPath("$[1].userCode").value("carol"));
    }

    @Test
    void 相手の一覧もログインしていなければ401() throws Exception {
        mockMvc.perform(get("/api/transfers/partners"))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(transferHistoryService);
    }

    @Test
    void ログインしていなければ401() throws Exception {
        mockMvc.perform(get("/api/transfers"))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(transferHistoryService);
    }
}
