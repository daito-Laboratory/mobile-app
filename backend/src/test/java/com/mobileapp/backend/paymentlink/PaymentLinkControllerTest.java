package com.mobileapp.backend.paymentlink;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.mobileapp.backend.common.CurrentUser;

@WebMvcTest(PaymentLinkController.class)
@Import(CurrentUser.class)
class PaymentLinkControllerTest {

    @Autowired
    MockMvc mvc;

    @MockitoBean
    PaymentLinkService service;

    @Test
    void ログインしていないと作ることも見ることも払うこともできない() throws Exception {
        mvc.perform(post("/api/payment-links").contentType(MediaType.APPLICATION_JSON).content("{\"amount\":500}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/payment-links/9")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/payment-links/9/pay")).andExpect(status().isUnauthorized());
        verifyNoInteractions(service);
    }

    @Test
    void リンクを作ると番号を返す() throws Exception {
        when(service.create(1, 500, null)).thenReturn(new PaymentLinkCreated(9));

        mvc.perform(post("/api/payment-links").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON).content("{\"amount\":500}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(9));
    }

    @ParameterizedTest
    @ValueSource(strings = {"0", "1.5", "100001", "null"})
    void 範囲外や小数の金額ではリンクを作れない(String amount) throws Exception {
        mvc.perform(post("/api/payment-links").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON).content("{\"amount\":%s}".formatted(amount)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").isNotEmpty());
        verifyNoInteractions(service);
    }

    @Test
    void リンクの内容を見て払える() throws Exception {
        when(service.get(2, "9")).thenReturn(new PaymentLinkResponse("alice", "Alice", 500, false, false, null));

        mvc.perform(get("/api/payment-links/9").sessionAttr(CurrentUser.SESSION_KEY, 2L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userCode").value("alice"))
                .andExpect(jsonPath("$.amount").value(500))
                .andExpect(jsonPath("$.mine").value(false));
        mvc.perform(post("/api/payment-links/9/pay").sessionAttr(CurrentUser.SESSION_KEY, 2L))
                .andExpect(status().isNoContent());
        verify(service).pay(2, "9", null);
    }
}
