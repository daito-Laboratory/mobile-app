package com.mobileapp.backend.payment;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.time.OffsetDateTime;
import java.util.List;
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

@WebMvcTest(PaymentController.class)
@Import(CurrentUser.class)
class PaymentControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean PaymentService payments;

    @Test
    void 未ログインでは承認できない() throws Exception {
        mvc.perform(post("/api/payment-requests/2/pay")).andExpect(status().isUnauthorized());
        verifyNoInteractions(payments);
    }

    @Test
    void 本人宛の請求を取得して承認できる() throws Exception {
        var at = OffsetDateTime.parse("2026-12-24T10:00:00+09:00");
        when(payments.pending(1)).thenReturn(List.of(
                new PaymentResponse(2, "bob", "Bob", 300, at, null, "昼食代"),
                new PaymentResponse(3, "carol", "Carol", 500, at,
                        new SentPaymentResponse.Split(4, "京都旅行", "旅行メンバー"), null)));
        mvc.perform(get("/api/payment-requests").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].userCode").value("bob"))
                .andExpect(jsonPath("$[0].createdAt").exists())
                .andExpect(jsonPath("$[0].memo").value("昼食代"))
                .andExpect(jsonPath("$[1].split.title").value("京都旅行"))
                .andExpect(jsonPath("$[1].memo").isEmpty());
        mvc.perform(post("/api/payment-requests/2/pay").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isNoContent());
        verify(payments).pay(1, 2, null);
    }

    @Test
    void 送った請求を支払われたかどうか付きで返す() throws Exception {
        var at = OffsetDateTime.parse("2026-12-24T10:00:00+09:00");
        when(payments.sent(1)).thenReturn(List.of(
                SentPaymentResponse.request(3, 500, at, new SentPaymentResponse.Person("bob", "Bob"), false,
                        new SentPaymentResponse.Split(4, "京都旅行", "旅行メンバー")),
                SentPaymentResponse.link(9, 1000, at.minusHours(1), List.of(new SentPaymentResponse.Person("carol", "Carol")))));
        mvc.perform(get("/api/payment-requests/sent").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].type").value("REQUEST"))
                .andExpect(jsonPath("$[0].payer.userCode").value("bob"))
                .andExpect(jsonPath("$[0].amount").value(500))
                .andExpect(jsonPath("$[0].paid").value(false))
                .andExpect(jsonPath("$[0].createdAt").exists())
                .andExpect(jsonPath("$[0].split.title").value("京都旅行"))
                .andExpect(jsonPath("$[0].split.groupName").value("旅行メンバー"))
                .andExpect(jsonPath("$[1].type").value("LINK"))
                .andExpect(jsonPath("$[1].payers[0].displayName").value("Carol"))
                .andExpect(jsonPath("$[0].payerId").doesNotExist());
    }

    @Test
    void 未ログインでは送った請求を見られない() throws Exception {
        mvc.perform(get("/api/payment-requests/sent")).andExpect(status().isUnauthorized());
        verifyNoInteractions(payments);
    }

    @ParameterizedTest
    @ValueSource(strings = {"0", "1.5", "100001"})
    void 範囲外や小数の請求を拒否する(String amount) throws Exception {
        mvc.perform(post("/api/payment-requests").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON).content("""
                        {"payerUserCode":"bob","amount":%s,"requestId":"f69449fb-ecb9-45cd-843c-b3472650c2cc"}
                        """.formatted(amount)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").isNotEmpty());
        verifyNoInteractions(payments);
    }
}
