package com.mobileapp.backend.transfer;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.OffsetDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentMatchers;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.mobileapp.backend.common.CurrentUser;

@WebMvcTest(TransferHistoryController.class)
@Import(CurrentUser.class)
class TransferHistoryControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private JdbcTemplate jdbcTemplate;

    @Test
    void 送受信の履歴を返す() throws Exception {
        when(jdbcTemplate.query(anyString(),
                ArgumentMatchers.<RowMapper<TransferHistoryController.TransferHistoryItem>>any(),
                eq(1L)))
                .thenReturn(List.of(
                        new TransferHistoryController.TransferHistoryItem(
                                1, "SENT", "Bob", 1200,
                                OffsetDateTime.parse("2026-12-20T12:00:00Z")),
                        new TransferHistoryController.TransferHistoryItem(
                                2, "RECEIVED", "Carol", 500,
                                OffsetDateTime.parse("2026-12-19T12:00:00Z"))));

        mockMvc.perform(get("/api/transfers").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].direction").value("SENT"))
                .andExpect(jsonPath("$[0].partnerName").value("Bob"))
                .andExpect(jsonPath("$[0].amount").value(1200))
                .andExpect(jsonPath("$[1].direction").value("RECEIVED"))
                .andExpect(jsonPath("$[1].partnerName").value("Carol"));
    }

    @Test
    void ログインしていなければ401() throws Exception {
        mockMvc.perform(get("/api/transfers"))
                .andExpect(status().isUnauthorized());
    }
}
